/*
 * DogClicker, a Vencord user plugin
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * "!click @someone" plays a dog clicker sound for the person who got clicked, if they have this plugin.
 * Nobody else hears it.
 */

import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import definePlugin, { makeRange, OptionType } from "@utils/types";
import { Message } from "@vencord/discord-types";
import { React, RelationshipStore, UserStore } from "@webpack/common";

import { CLICK } from "./sound";

// the ping has to come right after !click; more than one person is fine
const CMD = /^\s*!click((?:\s+<@!?\d+>)+)/i;
const MIN_GAP = 150;   // ms between clicks, so spam doesn't turn into one long noise

const settings = definePluginSettings({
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
    description: "Plays a dog clicker sound when someone sends !click @person (only the person who got clicked hears it, and they need the plugin too)",
    authors: [{ name: "Arham", id: 0n }],
    settings,

    flux: {
        MESSAGE_CREATE({ message, optimistic }: { message: Message; optimistic: boolean; }) {
            // your own messages come twice (once before Discord confirms them): only count the real one
            if (optimistic || !message?.content) return;
            const m = message.content.match(CMD);
            if (!m || RelationshipStore.isBlockedOrIgnored(message.author?.id)) return;

            const me = UserStore.getCurrentUser()?.id;
            if ([...m[1].matchAll(/\d+/g)].some(x => x[0] === me)) play();   // only for the one who got clicked
        },
    },
});
