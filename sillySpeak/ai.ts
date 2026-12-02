/*
 * AI mode: an AI rewrites tsundere and Shakespeare messages, which gets the context (and the drama) much better than the rules.
 * The AI is Ollama (on this computer or another one, like a Raspberry Pi) or a free online one (Groq, Gemini, OpenRouter).
 * Its answer is checked (not empty, not way longer, every link/@mention/emoji/number still there, none made up);
 * if the AI is off, too slow or its answer fails the check, the rules translate it instead.
 */

import type { PluginNative } from "@utils/types";

const Native = VencordNative.pluginHelpers.SillySpeak as PluginNative<typeof import("./native")>;

const TSUNDERE = `You rewrite Discord messages in a tsundere voice. Rules:
- Keep EXACTLY the same meaning and intent. A question stays a question, a request stays a request, a yes stays a yes, an argument stays an argument. Never refuse, never change the facts, never answer the message.
- The speaker is the same person who wrote the message, talking to the same people.
- Keep names, links, numbers, game names and emojis as they are. Never add new facts, people or links.
- Tsundere style, and VARY it. Mix: a little stuttering (W-what, I-it's), huffy "Hmph!", calling them "baka" or "idiot", flustered "W-what?!", grudging "fine, whatever", "d-don't get the wrong idea", or just an annoyed, embarrassed tone.
- Do NOT use "it's not like..." or "not that..." in most replies. Use it rarely.
- Short: one or two sentences, at most about twice as long as the original.
- Output ONLY the rewritten message.`;

// a few examples teach it the style better than more rules (on purpose: mostly without "not like")
const TSUNDERE_EXAMPLES: [string, string][] = [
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

const SHAKESPEARE = `You rewrite Discord messages as a dramatic Shakespearean character would say them. Rules:
- Keep EXACTLY the same meaning and intent. A question stays a question (asked the same way), a request stays a request. Never answer the message, never refuse, never change the facts.
- Numbers stay exactly the same digits (95 stays 95).
- The speaker is the same person who wrote the message, talking to the same people.
- Early Modern English: thou/thee/thy/thine, verbs like thou knowest / he doth / it hath / 'tis / 'twas, wherefore, prithee, forsooth, alas, methinks, anon, ere.
- Theatrical: exclamations, dramatic flair, a vivid metaphor or a rhetorical question now and then, like a line from a play.
- Keep names, links, game names and emojis as they are. Never add new facts, people or links.
- One to three short sentences. Output ONLY the rewritten message.`;

const SHAKESPEARE_EXAMPLES: [string, string][] = [
    ["thats confusing", "Confusing, sayest thou? Verily, 'tis a riddle to vex the wisest of men!"],
    ["it's not confusing, you just don't understand it", "Confusing? Nay! 'Tis the tongue of kings and poets! Thy ignorance wounds me deeply."],
    ["can you send me the notes for chemistry", "Prithee, good friend, wilt thou send me thy notes for chemistry? Mine own knowledge doth fail me sorely."],
    ["are you coming tomorrow?", "Art thou coming on the morrow? Speak, and ease my troubled heart!"],
    ["i got 80 on the test", "Hark! I have earned 80 upon the test, a triumph worthy of song!"],
    ["i'm so tired", "Alas, I am weary unto my very bones! Sleep, sweet sleep, why dost thou flee from me?"],
    ["wanna play valo later?", "Wilt thou join me anon upon the field of Valorant? Say yes, and glory shall be ours!"],
    ["lol you're so dumb", "Ha! Thou art a fool most magnificent, and thy wit doth wander lost!"],
];

const VOICES = {
    tsundere: { system: TSUNDERE, examples: TSUNDERE_EXAMPLES },
    shakespeare: { system: SHAKESPEARE, examples: SHAKESPEARE_EXAMPLES },
};
export type AiVoice = keyof typeof VOICES;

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

export async function aiRewrite(text: string, voice: AiVoice, c: AiConfig): Promise<{ text?: string; error?: string; }> {
    if (/```|`/.test(text)) return { error: "has code" };   // code is never sent through the AI
    const { system, examples } = VOICES[voice];
    const messages = [{ role: "system", content: system }];
    // said as "a message I'm sending", or small models answer it as if someone else wrote it
    const ask = (t: string) => ({ role: "user", content: `Rewrite this message I'm sending (I wrote it, keep it from my point of view):\n${t}` });
    for (const [a, b] of examples) messages.push(ask(a), { role: "assistant", content: b });
    messages.push(ask(text));

    const res = c.service === "ollama"
        ? await Native.chat(c.ollamaUrl, c.model, messages, c.timeoutMs)
        : await Native.online(c.service, c.key, c.model, messages, c.timeoutMs);
    if (res.error || res.text == null) return { error: res.error ?? "no answer" };

    let out = res.text.trim()
        .replace(/^<think>[\s\S]*?<\/think>\s*/i, "")              // thinking models
        .replace(/^(?:rewritten(?: message)?|tsundere|shakespeare)\s*:\s*/i, "")
        .replace(/<(https?:\/\/[^<>\s]+)>/g, "$1")                   // <link> -> link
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
    // numbers are facts: 95 has to stay 95 (but numbers inside links/mentions don't count)
    const nums = (t: string): string[] => t.replace(MUST_KEEP, "").match(/\d+/g) ?? [];
    const outNums = nums(out);
    for (const n of nums(text)) {
        const i = outNums.indexOf(n);
        if (i < 0) return { error: `changed the number ${n}` };
        outNums.splice(i, 1);
    }
    return { text: out };
}

export const warmUp = (url: string, model: string) => Native.warmUp(url, model);
