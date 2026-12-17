/*
 * DogClicker, a Vencord user plugin
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * "!click @someone" plays a dog clicker sound for people with this plugin:
 * always for the person who got clicked, and (by default) for everyone looking at that channel.
 */

import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import definePlugin, { makeRange, OptionType } from "@utils/types";
import { Message } from "@vencord/discord-types";
import { React, RelationshipStore, SelectedChannelStore, UserStore } from "@webpack/common";

import { CLICK } from "./sound";

// the ping has to come right after !click; more than one person is fine
const CMD = /^\s*!click((?:\s+<@!?\d+>)+)/i;
const MIN_GAP = 150;   // ms between clicks, so spam doesn't turn into one long noise

const settings = definePluginSettings({
    hear: {
        type: OptionType.SELECT,
        description: "Which clicks you hear",
        options: [
            { label: "When I get clicked, and any click in the channel I'm looking at", value: "channel", default: true },
            { label: "Only when I get clicked", value: "me" },
            { label: "Every click, in any channel", value: "all" },
        ],
    },
    volume: {
        type: OptionType.SLIDER,
        description: "How loud the click is",
        markers: makeRange(0, 100, 10),
        default: 50,
        stickToMarkers: false,
    },
    test: {
        type: OptionType.COMPONENT,
        component: () => React.createElement(Button, { size: "small", onClick: () => play() }, "Test click"),
    },
});

let last = 0;
function play() {
    const now = Date.now();
    if (now - last < MIN_GAP) return;
    last = now;
    const audio = new Audio(CLICK);
    audio.volume = Math.min(1, Math.max(0, settings.store.volume / 100));
    audio.play().catch(() => { });
}

export default definePlugin({
    name: "DogClicker",
    description: "Plays a dog clicker sound when someone sends !click @person (for the person who got clicked, and everyone with the plugin looking at that channel)",
    authors: [{ name: "Arham", id: 0n }],
    settings,

    flux: {
        MESSAGE_CREATE({ message, optimistic }: { message: Message; optimistic: boolean; }) {
            // your own messages come twice (once before Discord confirms them): only count the real one
            if (optimistic || !message?.content) return;
            const m = message.content.match(CMD);
            if (!m || RelationshipStore.isBlockedOrIgnored(message.author?.id)) return;

            const me = UserStore.getCurrentUser()?.id;
            const clickedMe = [...m[1].matchAll(/\d+/g)].some(x => x[0] === me);
            const here = message.channel_id === SelectedChannelStore.getChannelId();
            const { hear } = settings.store;
            if (clickedMe || hear === "all" || (hear === "channel" && here)) play();
        },
    },
});
