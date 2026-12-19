/*
 * JollyMode, a Vencord user plugin
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * Counts down to Christmas, and throws confetti when someone says something jolly.
 * Made to go with extras/jolly.css (snow, lights, Santa hats, snowman): the snowman says the countdown and
 * throws the confetti. Works without it too. Only you see it.
 */

import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import definePlugin, { OptionType } from "@utils/types";
import { Message } from "@vencord/discord-types";
import { React, RelationshipStore, SelectedChannelStore, UserStore } from "@webpack/common";

import { Jolly, Options } from "./jolly";

const JOLLY = /\b(?:jolly|joll[yi]ness|(?:merry|happy) (?:christmas|xmas|holidays)|merry crisis|ho ho ho|christmas|xmas|santa|snowman|feliz navidad)\b|🎄|🎅|⛄|☃/i;

let jolly: Jolly | undefined;

const settings = definePluginSettings({
    countdown: {
        type: OptionType.SELECT,
        description: "When to show how many sleeps til Christmas",
        options: [
            { label: "When Discord starts, and sometimes with the confetti", value: "start", default: true },
            { label: "Always", value: "always" },
            { label: "Never", value: "off" },
        ],
        onChange: () => jolly?.update(options()),
    },
    confetti: {
        type: OptionType.SELECT,
        description: "Confetti when someone says something jolly (\"merry christmas\", \"jolly\", \"ho ho ho\", 🎄...) in the chat you're looking at",
        options: [
            { label: "When anyone says it", value: "all", default: true },
            { label: "Only when someone else says it", value: "others" },
            { label: "Never", value: "off" },
        ],
    },
    test: {
        type: OptionType.COMPONENT,
        component: () => React.createElement(Button, { size: "small", onClick: () => jolly?.party() }, "BE JOLLY"),
    },
});

const options = () => ({ countdown: settings.store.countdown as Options["countdown"] });

export default definePlugin({
    name: "JollyMode",
    description: "Counts the sleeps til Christmas, and throws confetti when someone says something jolly. Goes with the Jolly Mode CSS (snow, lights, Santa hats): its snowman does the talking and throwing. Only you see it",
    authors: [{ name: "Arham", id: 0n }],
    settings,

    start() {
        jolly = new Jolly(options());
        jolly.start();
    },
    stop() {
        jolly?.stop();
        jolly = undefined;
    },

    flux: {
        MESSAGE_CREATE({ message, optimistic }: { message: Message; optimistic: boolean; }) {
            const { confetti } = settings.store;
            if (optimistic || confetti === "off" || !message?.content || !JOLLY.test(message.content)) return;
            if (message.channel_id !== SelectedChannelStore.getChannelId() || RelationshipStore.isBlockedOrIgnored(message.author?.id)) return;
            if (confetti === "others" && message.author?.id === UserStore.getCurrentUser()?.id) return;
            jolly?.party();
        },
    },
});
