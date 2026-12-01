/*
 * TsundereTranslator: your messages, but tsundere.
 *   "thanks for helping me" -> "I-it's not like I'm thankful or anything... b-but thanks for helping me. Baka!"
 *   💢 button in the chat bar -> turn tsundere mode on/off for every message
 *   !tsun <message>           -> just this one message
 * Commands (!uwu, !escape, /...), links, @mentions, emojis and `code` are left alone.
 * Ollama mode (off by default): a local AI does the rewriting, which understands context much better;
 * the rules take over whenever Ollama isn't running, is too slow, or gives a weird answer.
 */

import { ChatBarButton } from "@api/ChatButtons";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, showToast } from "@webpack/common";

import { aiTsundere, warmUp } from "./ai";
import { Level, tsundere } from "./translator";

const settings = definePluginSettings({
    alwaysOn: {
        type: OptionType.BOOLEAN,
        description: "Translate every message you send (the 💢 button in the chat bar turns this on/off). Off: only messages starting with !tsun",
        default: false,
    },
    level: {
        type: OptionType.SELECT,
        description: "How tsundere",
        options: [
            { label: "A little (some stutters)", value: "low" },
            { label: "Normal", value: "medium", default: true },
            { label: "MAXIMUM BAKA", value: "high" },
        ],
    },
    useOllama: {
        type: OptionType.BOOLEAN,
        description: "Ollama mode: let a local AI (Ollama) rewrite your messages, it gets the context much better. Takes a few seconds per message. If Ollama isn't running or is too slow, the normal rules are used",
        default: false,
        onChange: (on: boolean) => { if (on) warm(true); },
    },
    ollamaUrl: {
        type: OptionType.STRING,
        description: "Ollama mode: where Ollama runs (your own computer is http://localhost:11434)",
        default: "http://localhost:11434",
    },
    ollamaModel: {
        type: OptionType.STRING,
        description: "Ollama mode: which model to use (one from 'ollama list')",
        default: "qwen2.5:7b",
    },
    ollamaTimeout: {
        type: OptionType.NUMBER,
        description: "Ollama mode: wait at most this many seconds, then use the rules instead",
        default: 8,
    },
});

const ollamaArgs = () => [settings.store.ollamaUrl || "http://localhost:11434", settings.store.ollamaModel || "qwen2.5:7b"] as const;

// load the model in the background so your first message isn't the slow one
async function warm(tell = false) {
    if (IS_WEB || !settings.store.useOllama) return;
    const res = await warmUp(...ollamaArgs());
    if (tell) showToast({ text: res.error ? `Couldn't reach Ollama (${res.error}), the rules will be used` : `Ollama is ready (${ollamaArgs()[1]})` });
}

let lastFailToast = 0;
async function translate(text: string) {
    const level = (settings.store.level ?? "medium") as Level;
    if (settings.store.useOllama && !IS_WEB) {
        const timeout = Math.max(1, settings.store.ollamaTimeout || 8) * 1000;
        const res = await aiTsundere(text, ...ollamaArgs(), timeout);
        if (res.text) return res.text;
        // tell you why, but not on every single message
        if (res.error !== "has code" && Date.now() - lastFailToast > 60_000) {
            lastFailToast = Date.now();
            showToast({ text: `Ollama: ${res.error}. Used the rules instead` });
        }
    }
    return tsundere(text, level);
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

    start() { warm(); },

    async onBeforeMessageSend(_channelId, msg) {
        const content = msg.content;
        if (!content.trim() || content.startsWith("/")) return;
        const m = content.match(ONE_SHOT);
        let text: string;
        if (m) text = m[1];
        else if (settings.store.alwaysOn && !/^\s*[!/]/.test(content) && !(msg as any).meowTranslated) text = content;
        else return;
        msg.content = await translate(text);
    },

    chatBarButton: {
        icon: AngerIcon,
        render: ({ channel, isMainChat }) => {
            if (!isMainChat || !ChannelStore.getChannel(channel.id)) return null;
            return <TsunButton />;
        },
    },
});
