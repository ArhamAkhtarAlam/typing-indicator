/*
 * AI mode: an AI rewrites the message, which gets the context much better than the rules.
 * The AI is Ollama (on this computer or another one, like a Raspberry Pi) or a free online one (Groq, Gemini, OpenRouter).
 * Its answer is checked (not empty, not way longer, every link/@mention/emoji still there, none made up);
 * if the AI is off, too slow or its answer fails the check, the rules translate it instead.
 */

import type { PluginNative } from "@utils/types";

const Native = VencordNative.pluginHelpers.TsundereTranslator as PluginNative<typeof import("./native")>;

const SYSTEM = `You rewrite Discord messages in a tsundere voice. Rules:
- Keep EXACTLY the same meaning and intent. A question stays a question, a request stays a request, a yes stays a yes, an argument stays an argument. Never refuse, never change the facts, never answer the message.
- The speaker is the same person who wrote the message, talking to the same people.
- Keep names, links, numbers, game names and emojis as they are. Never add new facts, people or links.
- Tsundere style, and VARY it. Mix: a little stuttering (W-what, I-it's), huffy "Hmph!", calling them "baka" or "idiot", flustered "W-what?!", grudging "fine, whatever", "d-don't get the wrong idea", or just an annoyed, embarrassed tone.
- Do NOT use "it's not like..." or "not that..." in most replies. Use it rarely.
- Short: one or two sentences, at most about twice as long as the original.
- Output ONLY the rewritten message.`;

// a few examples teach it the style better than more rules (on purpose: mostly without "not like")
const EXAMPLES: [string, string][] = [
    ["i think i left my headphones at school", "Ugh, I think I left my headphones at school... today is the worst. Hmph."],
    ["no i can't come today, i'm busy", "N-no, I can't come today, I'm busy! D-don't look so sad, baka."],
    ["lol you're so dumb", "Pfft, you're SO dumb. Idiot."],
    ["it always does", "I-it always does! Obviously. Hmph."],
    ["you're just speaking weirdly", "W-what?! You're the one speaking weirdly, baka!"],
    ["can you send me the notes for chemistry", "C-can you send me the notes for chemistry? I just... need them. Don't ask!"],
    ["i finished my homework early today", "I finished my homework early today. Hmph, of course I did."],
    ["wanna play valo later?", "W-wanna play valo later? You'd better say yes, idiot."],
    ["yeah sure", "F-fine, sure. Whatever."],
    ["i miss you", "I-it's not like I miss you or anything! ...okay, maybe a little."],
];

// links, <@mentions>, <:emojis:>, :emoji: have to come back exactly
const MUST_KEEP = /https?:\/\/[^\s<>]*[^\s<>.,!?;:'")\]]|<[^<>\s]+>|:[a-z0-9_+-]+:/gi;   // a link stops before a , or . after it

export type Service = "ollama" | "groq" | "gemini" | "openrouter";
export interface AiConfig { service: Service; ollamaUrl: string; model: string; key: string; timeoutMs: number; }

// what each online service uses when onlineModel is left empty
export const DEFAULT_MODELS: Record<Exclude<Service, "ollama">, string> = {
    groq: "llama-3.3-70b-versatile",
    gemini: "gemini-flash-latest",
    openrouter: "openrouter/free",
};

export async function aiTsundere(text: string, c: AiConfig): Promise<{ text?: string; error?: string; }> {
    if (/```|`/.test(text)) return { error: "has code" };   // code is never sent through the AI
    const messages = [{ role: "system", content: SYSTEM }];
    // said as "a message I'm sending", or small models answer it as if someone else wrote it
    const ask = (t: string) => ({ role: "user", content: `Rewrite this message I'm sending (I wrote it, keep it from my point of view):\n${t}` });
    for (const [a, b] of EXAMPLES) messages.push(ask(a), { role: "assistant", content: b });
    messages.push(ask(text));

    const res = c.service === "ollama"
        ? await Native.chat(c.ollamaUrl, c.model, messages, c.timeoutMs)
        : await Native.online(c.service, c.key, c.model, messages, c.timeoutMs);
    if (res.error || res.text == null) return { error: res.error ?? "no answer" };

    let out = res.text.trim()
        .replace(/^<think>[\s\S]*?<\/think>\s*/i, "")              // thinking models
        .replace(/^(?:rewritten(?: message)?|tsundere)\s*:\s*/i, "")
        .replace(/^["“'](.*)["”']$/s, "$1")                         // quotes around the whole thing
        .trim();

    if (!out) return { error: "empty answer" };
    if (out.length > Math.max(200, text.length * 3)) return { error: "answer way too long" };
    const had: string[] = text.match(MUST_KEEP) ?? [];
    for (const keep of had) {
        if (!out.includes(keep)) return { error: `dropped ${keep}` };
    }
    for (const added of out.match(MUST_KEEP) ?? []) {
        if (!had.includes(added)) return { error: `made up ${added}` };   // no new links or pings
    }
    return { text: out };
}

export const warmUp = (url: string, model: string) => Native.warmUp(url, model);
