/*
 * SillySpeak: talk like a caveman, a pirate or Shakespeare.
 *   🗨 button in the chat bar  -> click: turn it on/off for every message, right-click: switch voice
 *   !caveman / !pirate / !shakespeare <message> -> just this one message
 * Commands (!uwu, !escape, /...), links, @mentions, emojis and `code` are left alone.
 */

import { ChatBarButton } from "@api/ChatButtons";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, showToast } from "@webpack/common";

import { LABELS, speak, Voice, VOICES } from "./translator";

const settings = definePluginSettings({
    voice: {
        type: OptionType.SELECT,
        description: "Which voice (right-click the chat bar button to switch quickly)",
        options: VOICES.map(v => ({ label: LABELS[v], value: v, default: v === "pirate" })),
    },
    alwaysOn: {
        type: OptionType.BOOLEAN,
        description: "Translate every message you send (click the chat bar button to turn this on/off). Off: only messages starting with !caveman, !pirate or !shakespeare",
        default: false,
    },
});

const voiceNow = (): Voice => VOICES.includes(settings.store.voice) ? settings.store.voice : "pirate";
const ONE_SHOT = /^\s*!(caveman|pirate|shakespeare|bard)\s+([\s\S]+)$/i;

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
                showToast({ text: alwaysOn ? "SillySpeak off" : `${LABELS[v]} on` });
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
    description: "Talk like a caveman (\"me want pizza. pizza good.\"), a pirate (\"Ahoy, send me yer notes, matey!\") or Shakespeare (\"Art thou coming on the morrow?\"). Click its chat bar button to turn it on for every message (right-click to switch voice), or start one message with !caveman, !pirate or !shakespeare",
    authors: [{ name: "Arham", id: 0n }],
    settings,

    onBeforeMessageSend(_channelId, msg) {
        const content = msg.content;
        if (!content.trim() || content.startsWith("/")) return;
        const m = content.match(ONE_SHOT);
        if (m) {
            const v = m[1].toLowerCase() === "bard" ? "shakespeare" : m[1].toLowerCase() as Voice;
            msg.content = speak(m[2], v);
        } else if (settings.store.alwaysOn && !/^\s*[!/]/.test(content) && !(msg as any).meowTranslated) {
            msg.content = speak(content, voiceNow());
        }
    },

    chatBarButton: {
        icon: () => <SpeakIcon />,
        render: ({ channel, isMainChat }) => {
            if (!isMainChat || !ChannelStore.getChannel(channel.id)) return null;
            return <SpeakButton />;
        },
    },
});
