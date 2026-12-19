/*
 * MessageFX: messages that edit themselves.
 *   !load <msg>          a fake loading bar fills up (sometimes with a fake error), then your message shows
 *   !drama <msg>         your message shows up a few words at a time
 *   !decode <msg>        glitchy symbols that decode into your message
 *   !countdown <msg>     3️⃣ 2️⃣ 1️⃣ then your message
 *   !boom [seconds] <msg> your message, then it turns into "💥 This message has self-destructed." (10s by default)
 *   !swap [seconds] <a> >> <b>  sends a, and once they've had time to read it, quietly edits it into b
 *                        (3-20s depending on length; it does show "edited", and notifications show a)
 *   !gift [@who] [what]  🎁 a present that unwraps itself (something random if you don't say what)
 *   !santa @who          🎅 Santa checks his list: naughty or nice (same answer all day)
 *   !naughty / !nice @who [why]  you decide which list they're on
 *   !fx                  shows this list (only to you)
 * @mentions in the message don't ping: Discord only pings for what's in a message when it's first sent.
 * Other plugins can change the real text through msg.messageFx.setText (RandomUwU does: traps still work on FX messages).
 */

import { sendBotMessage } from "@api/Commands";
import definePlugin from "@utils/types";
import { Message } from "@vencord/discord-types";
import { RestAPI, UserStore } from "@webpack/common";

import { build, Command, COMMANDS, Effect } from "./effects";

const CMD = new RegExp(`^\\s*!(fx|${COMMANDS.join("|")})(?:\\s+([\\s\\S]*))?$`, "i");

const HELP = [
    "**MessageFX**: messages that edit themselves",
    "`!load i have news`: fake loading bar, then your message",
    "`!drama i got a 95`: shows up a few words at a time",
    "`!decode secret plans`: glitchy symbols that decode into your message",
    "`!countdown we won`: 3️⃣ 2️⃣ 1️⃣ then your message",
    "`!boom 10 delete this later`: turns into 💥 after 10 seconds (3 to 600)",
    "`!swap i love you >> ok`: sends the first part, and once they've read it, it quietly becomes the second (3 to 20 seconds depending on length, or set it, 0.1 to 60: `!swap 8 i love you >> ok`, `!swap 0.1 i love you >> ok`). Shows \"edited\"; notifications show the first part",
    "🎄 `!gift @friend`: a present that unwraps itself into something random (or say what: `!gift @friend a hug`)",
    "🎄 `!santa @friend`: Santa checks if they're naughty or nice. `!naughty @friend ate my fries` / `!nice @friend` to decide yourself",
    "-# @mentions inside them don't ping (except the first message of !gift / !santa / !naughty / !nice)",
].join("\n");

// Discord doesn't say which sent message is which, so: your next own message in that channel is the one
interface Pending { channelId: string; at: number; fx: Effect; }
const pending: Pending[] = [];
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

async function edit(message: Message, content: string) {
    const url = `/channels/${message.channel_id}/messages/${message.id}`;
    for (let attempt = 0; attempt < 3; attempt++) {
        try {
            await RestAPI.patch({ url, body: { content } });
            return true;
        } catch (e: any) {
            if (e?.status === 429) { await sleep((e?.body?.retry_after ?? 2) * 1000 + 300); continue; }   // too fast: wait and try again
            return false;   // deleted, or no permission: stop
        }
    }
    return false;
}

async function play(fx: Effect, message: Message) {
    for (const frame of fx.frames) {
        await sleep(frame.wait);
        if (!await edit(message, frame.content)) return;
    }
}

export default definePlugin({
    name: "MessageFX",
    description: "Messages that edit themselves: !load (fake loading bar), !drama (a few words at a time), !decode (glitch that decodes), !countdown (3 2 1), !boom (self-destructs) and !swap (sends one thing, once they've read it it's something else), plus 🎄 !gift and !santa / !naughty / !nice. Type !fx for the list",
    authors: [{ name: "Arham", id: 0n }],

    onBeforeMessageSend(channelId, msg) {
        const m = msg.content.match(CMD);
        if (!m) return;
        const cmd = m[1].toLowerCase();
        if (cmd === "fx") {
            sendBotMessage(channelId, { content: HELP });
            return { cancel: true };
        }
        const fx = build(cmd as Command, m[2] ?? "");
        if ("error" in fx) {
            sendBotMessage(channelId, { content: fx.error });
            return { cancel: true };
        }
        msg.content = fx.first;
        const now = Date.now();
        while (pending.length && now - pending[0].at > 60_000) pending.shift();   // never matched: forget
        const entry: Pending = { channelId, at: now, fx };
        pending.push(entry);
        // SillySpeak and AutoMeow leave it alone; RandomUwU can still uwuify the real text (so traps can't be dodged with !load)
        (msg as any).messageFx = {
            text: fx.text,
            setText(text: string) {
                const again = build(cmd as Command, fx.prefix + text);
                if ("error" in again) return;
                entry.fx = again;
                msg.content = again.first;
                this.text = text;
            },
        };
    },

    flux: {
        MESSAGE_CREATE({ message, optimistic }: { message: Message; optimistic: boolean; }) {
            if (optimistic || !pending.length || message?.author?.id !== UserStore.getCurrentUser()?.id) return;
            const i = pending.findIndex(p => p.channelId === message.channel_id && Date.now() - p.at < 60_000);
            if (i < 0) return;
            const [p] = pending.splice(i, 1);
            play(p.fx, message);
        },
    },
});
