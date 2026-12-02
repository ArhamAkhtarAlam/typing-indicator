/*
 * SillySpeak: talk like a caveman, a pirate, Shakespeare or a tsundere.
 *   🗨 button in the chat bar  -> click: turn it on/off for every message, right-click: switch voice
 *   !caveman / !pirate / !shakespeare / !tsun <message> -> just this one message
 * Commands (!uwu, !escape, /...), links, @mentions, emojis and `code` are left alone.
 * Tsundere has extras (it used to be its own plugin, TsundereTranslator): three levels. And an optional AI
 * writes proper dramatic Shakespeare and the tsundere messages the rules don't know: Ollama on this computer or another one (like a Raspberry Pi),
 * or a free online AI with an API key (Groq, Gemini, OpenRouter). It can wait for the AI before sending,
 * or send right away and edit the message once the AI answers. The rules take over whenever the AI fails.
 */

import { ChatBarButton } from "@api/ChatButtons";
import { definePluginSettings, PlainSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Message } from "@vencord/discord-types";
import { ChannelStore, RestAPI, showToast, UserStore } from "@webpack/common";

import { AiConfig, aiRewrite, AiVoice, DEFAULT_MODELS, Service, warmUp } from "./ai";
import { LABELS, speak, Voice, VOICES } from "./translator";
import { Level, translate as tsundere } from "./tsundere";

const settings = definePluginSettings({
    voice: {
        type: OptionType.SELECT,
        description: "Which voice (right-click the chat bar button to switch quickly)",
        options: VOICES.map(v => ({ label: LABELS[v], value: v, default: v === "pirate" })),
    },
    alwaysOn: {
        type: OptionType.BOOLEAN,
        description: "Translate every message you send (click the chat bar button to turn this on/off). Off: only messages starting with !caveman, !pirate, !shakespeare or !tsun",
        default: false,
    },
    level: {
        type: OptionType.SELECT,
        description: "Tsundere: how tsundere (for the rules; the AI does its own thing)",
        options: [
            { label: "A little (some stutters)", value: "low" },
            { label: "Normal", value: "medium", default: true },
            { label: "MAXIMUM BAKA", value: "high" },
        ],
    },
    ai: {
        type: OptionType.SELECT,
        description: "AI for Shakespeare and tsundere: an AI writes proper dramatic Shakespeare (every message) and the tsundere messages the rules don't know. Caveman and pirate always use the rules. If the AI fails, the rules are used",
        options: [
            { label: "Off (just the rules, instant)", value: "off", default: true },
            { label: "Ollama (this computer, or another one like a Raspberry Pi: set ollamaUrl)", value: "ollama" },
            { label: "Groq (free API key from console.groq.com, very fast)", value: "groq" },
            { label: "Google Gemini (free API key from aistudio.google.com; Google may use the messages to improve its AI)", value: "gemini" },
            { label: "OpenRouter (free API key from openrouter.ai, about 50 messages a day)", value: "openrouter" },
        ],
        onChange: () => warm(true),
    },
    aiDelivery: {
        type: OptionType.SELECT,
        description: "AI: wait for the AI before sending, or send your message right away and edit it once the AI answers (best for a slow AI like a Raspberry Pi)",
        options: [
            { label: "Wait for the AI, then send (up to aiTimeout seconds)", value: "wait", default: true },
            { label: "Send right away as typed, edit it when the AI is done (shows 'edited')", value: "edit" },
        ],
    },
    aiTimeout: {
        type: OptionType.NUMBER,
        description: "AI: how many seconds to wait for the AI before using the rules. With 'edit it when the AI is done', it waits up to 15x this (2 minutes by default)",
        default: 8,
    },
    ollamaUrl: {
        type: OptionType.STRING,
        description: "AI, Ollama: where it runs. This computer: http://localhost:11434. A Raspberry Pi: http://<its IP>:11434 (start Ollama there with OLLAMA_HOST=0.0.0.0)",
        default: "http://localhost:11434",
    },
    ollamaModel: {
        type: OptionType.STRING,
        description: "AI, Ollama: which model (one from 'ollama list'). On a Raspberry Pi use a small one like qwen2.5:1.5b",
        default: "qwen2.5:7b",
    },
    apiKey: {
        type: OptionType.STRING,
        description: "AI, Groq / Gemini / OpenRouter: your free API key (saved in Vencord's settings on this computer, and only sent to the service you picked)",
        default: "",
    },
    onlineModel: {
        type: OptionType.STRING,
        description: `AI, Groq / Gemini / OpenRouter: which model. Empty = ${DEFAULT_MODELS.groq} on Groq, ${DEFAULT_MODELS.gemini} on Gemini, ${DEFAULT_MODELS.openrouter} on OpenRouter`,
        default: "",
    },
}).withPrivateSettings<{ tsundereMoved?: boolean; }>();

const voiceNow = (): Voice => VOICES.includes(settings.store.voice) ? settings.store.voice : "pirate";
const ONE_SHOT = /^\s*!(caveman|pirate|shakespeare|bard|tsun|tsundere)\s+([\s\S]+)$/i;

// ---------- tsundere's AI ----------
const service = () => (settings.store.ai ?? "off") as Service | "off";
const editLater = () => service() !== "off" && settings.store.aiDelivery === "edit";

function config(): AiConfig {
    const s = service() as Service;
    const secs = Math.max(1, settings.store.aiTimeout || 8) * (editLater() ? 15 : 1);
    return {
        service: s,
        ollamaUrl: settings.store.ollamaUrl || "http://localhost:11434",
        model: s === "ollama" ? (settings.store.ollamaModel || "qwen2.5:7b") : (settings.store.onlineModel?.trim() || DEFAULT_MODELS[s]),
        key: settings.store.apiKey ?? "",
        timeoutMs: secs * 1000,
    };
}

// load the Ollama model in the background so your first tsundere message isn't the slow one
async function warm(tell = false) {
    if (IS_WEB || service() !== "ollama") return;
    const c = config();
    const res = await warmUp(c.ollamaUrl, c.model);
    if (tell) showToast({ text: res.error ? `Couldn't reach Ollama (${res.error}), the rules will be used` : `Ollama is ready (${c.model})` });
}

// the AI is only asked when the rules don't know the message: the rules are instant and say it better
const needsAi = (rules: { known: boolean; }) => !rules.known && service() !== "off" && !IS_WEB;

let lastFailToast = 0;
async function askAi(text: string, rulesText: string, voice: AiVoice) {
    const res = await aiRewrite(text, voice, config());
    if (res.text) return res.text;
    // tell you why, but not on every single message
    if (res.error !== "has code" && Date.now() - lastFailToast > 60_000) {
        lastFailToast = Date.now();
        showToast({ text: `AI: ${res.error}. Used the rules instead` });
    }
    return rulesText;
}

// send now, edit later. Discord doesn't say which sent message is which, so: your next own message in that channel is the one
interface Pending { channelId: string; at: number; result: Promise<string>; }
const pending: Pending[] = [];

async function editWhenReady(p: Pending, message: Message) {
    const content = await p.result;
    if (!content || content === message.content) return;
    try {
        await RestAPI.patch({ url: `/channels/${message.channel_id}/messages/${message.id}`, body: { content } });
    } catch {
        // deleted it in the meantime, or no permission: nothing to do
    }
}

// TsundereTranslator was its own plugin before: bring its settings over once
function moveTsundereSettings() {
    if (settings.store.tsundereMoved) return;
    settings.store.tsundereMoved = true;
    const old = PlainSettings.plugins.TsundereTranslator as Record<string, any> | undefined;
    if (!old) return;
    for (const key of ["level", "ai", "aiDelivery", "aiTimeout", "ollamaUrl", "ollamaModel", "apiKey", "onlineModel"] as const) {
        if (old[key] !== undefined) (settings.store as any)[key] = old[key];
    }
    if (old.useOllama && service() === "off") settings.store.ai = "ollama";   // its very first version
    if (old.enabled && old.alwaysOn) {
        settings.store.voice = "tsundere";
        settings.store.alwaysOn = true;
    }
}

// ---------- button ----------
function SpeakIcon({ on }: { on?: boolean; }) {
    // a speech bubble with a little star
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill={on ? "#f0b232" : "currentColor"}>
            <path d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" opacity={on ? 1 : 0.9} />
            <path d="M12 6l1.2 2.6 2.8.3-2.1 1.9.6 2.8L12 12.2l-2.5 1.4.6-2.8L8 8.9l2.8-.3z" fill="var(--background-primary, #313338)" />
        </svg>
    );
}

function SpeakButton() {
    const { alwaysOn, voice } = settings.use(["alwaysOn", "voice"]);
    const v: Voice = VOICES.includes(voice) ? voice : "pirate";
    return (
        <ChatBarButton
            tooltip={`${LABELS[v]} is ${alwaysOn ? "ON" : "off"} (click: turn ${alwaysOn ? "off" : "on"}, right-click: switch voice)`}
            onClick={() => {
                settings.store.alwaysOn = !alwaysOn;
                showToast({ text: alwaysOn ? "SillySpeak off" : `${LABELS[v]} on${v === "tsundere" ? "... n-not that you asked! 💢" : ""}` });
            }}
            onContextMenu={e => {
                e.preventDefault();
                const next = VOICES[(VOICES.indexOf(v) + 1) % VOICES.length];
                settings.store.voice = next;
                showToast({ text: `${LABELS[next]} voice` });
            }}
        >
            <SpeakIcon on={alwaysOn} />
        </ChatBarButton>
    );
}

export default definePlugin({
    name: "SillySpeak",
    description: "Talk like a caveman (\"me want pizza. pizza good.\"), a pirate (\"Ahoy, send me yer notes, matey!\"), Shakespeare (\"Art thou coming on the morrow?\") or a tsundere (\"I-it's not like I missed you or anything, baka!\"). Click its chat bar button to turn it on for every message (right-click to switch voice), or start one message with !caveman, !pirate, !shakespeare or !tsun",
    authors: [{ name: "Arham", id: 0n }],
    settings,

    start() {
        moveTsundereSettings();
        warm();
    },

    async onBeforeMessageSend(channelId, msg) {
        const content = msg.content;
        if (!content.trim() || content.startsWith("/")) return;

        let voice: Voice, text: string;
        const m = content.match(ONE_SHOT);
        if (m) {
            const w = m[1].toLowerCase();
            voice = w === "bard" ? "shakespeare" : w.startsWith("tsun") ? "tsundere" : w as Voice;
            text = m[2];
        } else if (settings.store.alwaysOn && !/^\s*[!/]/.test(content) && !(msg as any).meowTranslated && !(msg as any).messageFx) {
            voice = voiceNow();
            text = content;
        } else return;

        // the rules' version: what gets sent if there's no AI (or it fails)
        let rules: { text: string; known: boolean; };
        if (voice === "tsundere") rules = tsundere(text, (settings.store.level ?? "medium") as Level);
        else rules = { text: speak(text, voice), known: voice !== "shakespeare" };   // Shakespeare always goes to the AI
        if (!needsAi(rules)) { msg.content = rules.text; return; }
        const aiVoice = voice as AiVoice;

        if (editLater()) {
            // send it as typed now; the AI (or the rules, if it fails) rewrites it in the background
            msg.content = text;
            const now = Date.now();
            while (pending.length && now - pending[0].at > 60_000) pending.shift();   // never matched: forget
            pending.push({ channelId, at: now, result: askAi(text, rules.text, aiVoice) });
            return;
        }
        msg.content = await askAi(text, rules.text, aiVoice);
    },

    flux: {
        MESSAGE_CREATE({ message, optimistic }: { message: Message; optimistic: boolean; }) {
            if (optimistic || !pending.length || message?.author?.id !== UserStore.getCurrentUser()?.id) return;
            const i = pending.findIndex(p => p.channelId === message.channel_id && Date.now() - p.at < 60_000);
            if (i < 0) return;
            const [p] = pending.splice(i, 1);
            editWhenReady(p, message);
        },
    },

    chatBarButton: {
        icon: () => <SpeakIcon />,
        render: ({ channel, isMainChat }) => {
            if (!isMainChat || !ChannelStore.getChannel(channel.id)) return null;
            return <SpeakButton />;
        },
    },
});
