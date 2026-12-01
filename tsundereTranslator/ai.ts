/*
 * Ollama mode: a local AI rewrites the message, which gets the context much better than the rules.
 * Its answer is checked (not empty, not way longer, every link/@mention/emoji still there);
 * if Ollama is off, too slow or its answer fails the check, the rules translate it instead.
 */

import type { PluginNative } from "@utils/types";

const Native = VencordNative.pluginHelpers.TsundereTranslator as PluginNative<typeof import("./native")>;

const SYSTEM = `You rewrite Discord messages in a tsundere voice. Rules:
- Keep EXACTLY the same meaning and intent. A question stays a question, a request stays a request, a yes stays a yes. Never refuse, never change the facts, never answer the message.
- The speaker is the same person who wrote the message, talking to the same people.
- Keep names, links, numbers, game names and emojis as they are. Never add new facts, people or links.
- Tsundere style: a little stuttering (I-it's, W-what), embarrassed denial that still makes the real meaning clear ("it's not like I..., b-but..."), sometimes "hmph" or "baka".
- Short: one or two sentences, at most about twice as long as the original.
- Output ONLY the rewritten message.`;

// a few examples teach it the style better than more rules
const EXAMPLES: [string, string][] = [
    ["i think i left my headphones at school", "I-I think I left my headphones at school... it's not like I'm upset about it or anything! Hmph."],
    ["no i can't come today, i'm busy", "N-no, I can't come today, I'm busy! It's not like I don't want to or anything..."],
    ["lol you're so dumb", "Pfft, you're so dumb, baka! N-not that it's cute or anything."],
    ["can you send me the notes for chemistry", "C-can you send me the notes for chemistry? N-not that I need them or anything!"],
    ["i finished my homework early today", "I-I finished my homework early today. Not that I want you to be impressed or anything, hmph!"],
    ["wanna play valo later?", "W-wanna play valo later? It's not like I want to play with YOU specifically... b-but are you free?"],
    ["yeah sure", "F-fine, sure. Not because you asked or anything!"],
];

// links, <@mentions>, <:emojis:>, :emoji: have to come back exactly
const MUST_KEEP = /https?:\/\/[^\s<>]*[^\s<>.,!?;:'")\]]|<[^<>\s]+>|:[a-z0-9_+-]+:/gi;   // a link stops before a , or . after it

export async function aiTsundere(text: string, url: string, model: string, timeoutMs: number): Promise<{ text?: string; error?: string; }> {
    if (/```|`/.test(text)) return { error: "has code" };   // code is never sent through the AI
    const messages = [{ role: "system", content: SYSTEM }];
    // said as "a message I'm sending", or small models answer it as if someone else wrote it
    const ask = (t: string) => ({ role: "user", content: `Rewrite this message I'm sending (I wrote it, keep it from my point of view):\n${t}` });
    for (const [a, b] of EXAMPLES) messages.push(ask(a), { role: "assistant", content: b });
    messages.push(ask(text));

    const res = await Native.chat(url, model, messages, timeoutMs);
    if (res.error || res.text == null) return { error: res.error ?? "no answer" };

    let out = res.text.trim()
        .replace(/^<think>[\s\S]*?<\/think>\s*/i, "")              // thinking models
        .replace(/^(?:rewritten(?: message)?|tsundere)\s*:\s*/i, "")
        .replace(/^["“'](.*)["”']$/s, "$1")                         // quotes around the whole thing
        .trim();

    if (!out) return { error: "empty answer" };
    if (out.length > Math.max(200, text.length * 3)) return { error: "answer way too long" };
    const had = text.match(MUST_KEEP) ?? [];
    for (const keep of had) {
        if (!out.includes(keep)) return { error: `dropped ${keep}` };
    }
    for (const added of out.match(MUST_KEEP) ?? []) {
        if (!had.includes(added)) return { error: `made up ${added}` };   // no new links or pings
    }
    return { text: out };
}

export const warmUp = (url: string, model: string) => Native.warmUp(url, model);
