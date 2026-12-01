/*
 * TsundereTranslator: your messages, but tsundere.
 *   "thanks for helping me" -> "I-it's not like I'm thankful or anything... b-but thanks for helping me. Baka!"
 *   💢 button in the chat bar -> turn tsundere mode on/off for every message
 *   !tsun <message>           -> just this one message
 * Commands (!uwu, !escape, /...), links, @mentions, emojis and `code` are left alone.
 */

import { ChatBarButton } from "@api/ChatButtons";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, showToast } from "@webpack/common";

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
});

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

    onBeforeMessageSend(_channelId, msg) {
        const content = msg.content;
        if (!content.trim() || content.startsWith("/")) return;
        const m = content.match(ONE_SHOT);
        let text: string;
        if (m) text = m[1];
        else if (settings.store.alwaysOn && !/^\s*[!/]/.test(content) && !(msg as any).meowTranslated) text = content;
        else return;
        msg.content = tsundere(text, (settings.store.level ?? "medium") as Level);
    },

    chatBarButton: {
        icon: AngerIcon,
        render: ({ channel, isMainChat }) => {
            if (!isMainChat || !ChannelStore.getChannel(channel.id)) return null;
            return <TsunButton />;
        },
    },
});
