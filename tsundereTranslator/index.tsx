/*
 * TsundereTranslator: your messages, but tsundere.
 *   "thanks for helping me" -> "I-it's not like I'm thankful or anything... b-but thanks for helping me. Baka!"
 *   💢 button in the chat bar -> turn tsundere mode on/off for every message
 *   !tsun <message>           -> just this one message
 * Commands (!uwu, !escape, /...), links, @mentions, emojis and `code` are left alone.
 * AI mode (off by default): an AI does the rewriting, which understands context much better:
 *   Ollama on this computer or another one (like a Raspberry Pi), or a free online AI with an API key
 *   (Groq, Gemini, OpenRouter). It can wait for the AI before sending, or send right away and edit the
 *   message once the AI answers (good for a slow AI). The rules take over whenever the AI fails.
 */

import { ChatBarButton } from "@api/ChatButtons";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { Message } from "@vencord/discord-types";
import { ChannelStore, RestAPI, showToast, UserStore } from "@webpack/common";

import { AiConfig, aiTsundere, DEFAULT_MODELS, Service, warmUp } from "./ai";
import { Level, translate } from "./translator";

const settings = definePluginSettings({
    alwaysOn: {
        type: OptionType.BOOLEAN,
        description: "Translate every message you send (the 💢 button in the chat bar turns this on/off). Off: only messages starting with !tsun",
        default: false,
    },
    level: {
        type: OptionType.SELECT,
        description: "How tsundere (for the rules; the AI does its own thing)",
        options: [
            { label: "A little (some stutters)", value: "low" },
            { label: "Normal", value: "medium", default: true },
            { label: "MAXIMUM BAKA", value: "high" },
        ],
    },
    ai: {
        type: OptionType.SELECT,
        description: "AI mode: let an AI rewrite your messages, it gets the context much better. If it fails, the rules are used",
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
        description: "AI mode: wait for the AI before sending, or send your message right away and edit it once the AI answers (best for a slow AI like a Raspberry Pi)",
        options: [
            { label: "Wait for the AI, then send (up to aiTimeout seconds)", value: "wait", default: true },
            { label: "Send right away as typed, edit it when the AI is done (shows 'edited')", value: "edit" },
        ],
    },
    aiTimeout: {
        type: OptionType.NUMBER,
        description: "AI mode: how many seconds to wait for the AI before using the rules. With 'edit it when the AI is done', it waits up to 15x this (2 minutes by default)",
        default: 8,
    },
    ollamaUrl: {
        type: OptionType.STRING,
        description: "Ollama: where it runs. This computer: http://localhost:11434. A Raspberry Pi: http://<its IP>:11434 (start Ollama there with OLLAMA_HOST=0.0.0.0)",
        default: "http://localhost:11434",
    },
    ollamaModel: {
        type: OptionType.STRING,
        description: "Ollama: which model (one from 'ollama list'). On a Raspberry Pi use a small one like qwen2.5:1.5b",
        default: "qwen2.5:7b",
    },
    apiKey: {
        type: OptionType.STRING,
        description: "Groq / Gemini / OpenRouter: your free API key (saved in Vencord's settings on this computer, and only sent to the service you picked)",
        default: "",
    },
    onlineModel: {
        type: OptionType.STRING,
        description: `Groq / Gemini / OpenRouter: which model. Empty = ${DEFAULT_MODELS.groq} on Groq, ${DEFAULT_MODELS.gemini} on Gemini, ${DEFAULT_MODELS.openrouter} on OpenRouter`,
        default: "",
    },
});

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

// load the Ollama model in the background so your first message isn't the slow one
async function warm(tell = false) {
    if (IS_WEB || service() !== "ollama") return;
    const c = config();
    const res = await warmUp(c.ollamaUrl, c.model);
    if (tell) showToast({ text: res.error ? `Couldn't reach Ollama (${res.error}), the rules will be used` : `Ollama is ready (${c.model})` });
}

// the AI is only asked when the rules don't know the message: the rules are instant and say it better
const needsAi = (rules: { known: boolean; }) => !rules.known && service() !== "off" && !IS_WEB;

let lastFailToast = 0;
async function askAi(text: string, rulesText: string) {
    const res = await aiTsundere(text, config());
    if (res.text) return res.text;
    // tell you why, but not on every single message
    if (res.error !== "has code" && Date.now() - lastFailToast > 60_000) {
        lastFailToast = Date.now();
        showToast({ text: `AI: ${res.error}. Used the rules instead` });
    }
    return rulesText;
}

// ---------- send now, edit later ----------
// Discord doesn't say which sent message is which, so: your next own message in that channel is the one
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

const ONE_SHOT = /^\s*!tsun(?:dere)?\s+([\s\S]+)$/i;

function AngerIcon({ on }: { on?: boolean; }) {
    // the 💢 anger mark: four curved corners
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={on ? "#f23f43" : "currentColor"}
            strokeWidth="2.6" strokeLinecap="round">
            <path d="M9 3.5c.3 3.2-2.3 5.8-5.5 5.5" />
            <path d="M15 3.5c-.3 3.2 2.3 5.8 5.5 5.5" />
            <path d="M9 20.5c.3-3.2-2.3-5.8-5.5-5.5" />
            <path d="M15 20.5c-.3-3.2 2.3-5.8 5.5-5.5" />
        </svg>
    );
}

function TsunButton() {
    const { alwaysOn } = settings.use(["alwaysOn"]);
    return (
        <ChatBarButton
            tooltip={alwaysOn ? "Tsundere mode is ON (click to turn off)" : "Tsundere mode is off (click to turn on)"}
            onClick={() => {
                settings.store.alwaysOn = !alwaysOn;
                showToast({ text: alwaysOn ? "Tsundere mode off" : "Tsundere mode on... n-not that you asked! 💢" });
            }}
        >
            <AngerIcon on={alwaysOn} />
        </ChatBarButton>
    );
}

export default definePlugin({
    name: "TsundereTranslator",
    description: "Turns your messages tsundere (\"I-it's not like I missed you or anything, baka!\"). Click the 💢 button in the chat bar to turn it on for every message, or start one message with !tsun",
    authors: [{ name: "Arham", id: 0n }],
    settings,

    start() {
        // the first version had an on/off switch for Ollama
        const old = settings.store as any;
        if (old.useOllama && service() === "off") { settings.store.ai = "ollama"; old.useOllama = false; }
        warm();
    },

    async onBeforeMessageSend(channelId, msg) {
        const content = msg.content;
        if (!content.trim() || content.startsWith("/")) return;
        const m = content.match(ONE_SHOT);
        let text: string;
        if (m) text = m[1];
        else if (settings.store.alwaysOn && !/^\s*[!/]/.test(content) && !(msg as any).meowTranslated) text = content;
        else return;

        const rules = translate(text, (settings.store.level ?? "medium") as Level);
        if (!needsAi(rules)) { msg.content = rules.text; return; }

        if (editLater()) {
            // send it as typed now; the AI (or the rules, if it fails) rewrites it in the background
            msg.content = text;
            const now = Date.now();
            while (pending.length && now - pending[0].at > 60_000) pending.shift();   // never matched: forget
            pending.push({ channelId, at: now, result: askAi(text, rules.text) });
            return;
        }
        msg.content = await askAi(text, rules.text);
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
        icon: () => <AngerIcon />,
        render: ({ channel, isMainChat }) => {
            if (!isMainChat || !ChannelStore.getChannel(channel.id)) return null;
            return <TsunButton />;
        },
    },
});
