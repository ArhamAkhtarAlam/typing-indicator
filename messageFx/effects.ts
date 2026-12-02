/*
 * MessageFX's effects. Each one is: what to send first, then a list of edits (and how long to wait before each).
 * Edits are at least ~1 second apart and there are only a few, so Discord's edit limits don't kick in.
 */

export interface Frame { content: string; wait: number; }   // wait = ms before this edit
export interface Effect {
    first: string; frames: Frame[];
    text: string;     // the real message
    prefix: string;   // what came before it (the seconds for !boom), to build it again with a changed text
}

export const MAX_LEN = 2000;
const rand = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const chance = (p: number) => Math.random() < p;

// ---------- !load: a fake loading bar ----------
const bar = (p: number) => { const n = Math.round(p / 10); return "█".repeat(n) + "░".repeat(10 - n); };
const loading = (p: number) => `⏳ Loading message… \`[${bar(p)}]\` ${p}%`;

type Made = Omit<Effect, "text" | "prefix">;

export function load(text: string): Made {
    const steps = [rand(8, 22), rand(31, 49), rand(55, 74), rand(80, 93), 99];
    const frames: Frame[] = [];
    for (const p of steps) {
        frames.push({ content: loading(p), wait: p === 99 ? rand(1200, 1600) : rand(1100, 1600) });
        if (p > 50 && p < 75 && chance(0.3)) {
            frames.push({ content: "⚠️ Error: message too powerful. Retrying…", wait: 1500 });
        }
    }
    frames.push({ content: text, wait: rand(2200, 3200) });   // stuck at 99% for a bit, like real loading bars
    return { first: loading(0), frames };
}

// ---------- !drama: a few words at a time ----------
export function drama(text: string): Made {
    const words = text.split(/(\s+)/).filter(w => w.length);   // keeps the spaces/newlines
    const real = words.filter(w => /\S/.test(w));
    const parts = Math.min(5, Math.max(2, real.length));
    const per = Math.ceil(real.length / parts);
    const frames: Frame[] = [];
    let shown = 0, out = "";
    for (const w of words) {
        out += w;
        if (/\S/.test(w) && ++shown % per === 0 && shown < real.length) frames.push({ content: `${out}…`, wait: rand(1300, 1900) });
    }
    frames.push({ content: text, wait: rand(1400, 2000) });
    return { first: "🎭 …", frames };
}

// ---------- !decode: glitchy symbols that turn into the message ----------
// none of these are Discord formatting (no * _ ~ | > # ` \\), so the glitch frames show as they are
const GLITCH = [..."!@$%&?=+▓▒░█▚▞¤§"];
// links, @mentions, emojis and `code` stay as they are in every frame (glitching them would break them)
const KEEP = /```[\s\S]*?```|`[^`]*`|https?:\/\/\S+|<[^<>\s]+>|:[a-z0-9_+-]+:/gi;

export function decode(text: string): Made {
    const keepRanges = [...text.matchAll(KEEP)].map(m => [m.index!, m.index! + m[0].length]);
    // one entry per character (emojis count as one), remembering where it is in the text
    const chars: { c: string; keep: boolean; }[] = [];
    let at = 0;
    for (const c of text) {
        chars.push({ c, keep: !/\S/.test(c) || keepRanges.some(([a, b]) => at >= a && at < b) });
        at += c.length;
    }
    // which characters are still glitched after each step (random order, so it "decodes" all over)
    const order = chars.map((_, i) => i).filter(i => !chars[i].keep).sort(() => Math.random() - 0.5);
    const glitch = (revealed: number) => {
        const hidden = new Set(order.slice(revealed));
        return chars.map((ch, i) => hidden.has(i) ? GLITCH[rand(0, GLITCH.length - 1)] : ch.c).join("");
    };
    const steps = 4;
    const frames: Frame[] = [];
    for (let s = 1; s < steps; s++) frames.push({ content: glitch(Math.floor(order.length * s / steps)), wait: rand(1000, 1300) });
    frames.push({ content: text, wait: rand(1000, 1300) });
    return { first: glitch(0), frames };
}

// ---------- !countdown ----------
export function countdown(text: string): Made {
    return {
        first: "3️⃣",
        frames: [{ content: "2️⃣", wait: 1100 }, { content: "1️⃣", wait: 1100 }, { content: text, wait: 1100 }],
    };
}

// ---------- !boom: self-destructs ----------
export function boom(text: string, seconds: number): Made {
    return {
        first: `${text}\n-# 💣 self-destructs in ${seconds}s`,
        frames: [{ content: "💥 *This message has self-destructed.*", wait: seconds * 1000 }],
    };
}

// ---------- !swap: send one thing, then once they've read it, quietly turn it into another ----------
// "!swap i love you >> ok": they read "i love you" (and get it in the notification), then it says "ok"
// how long it takes to read: 2 seconds + 0.3 per word, between 3 and 20 seconds
export const readTime = (text: string) => Math.min(20, Math.max(3, Math.round(2 + 0.3 * text.split(/\s+/).filter(Boolean).length)));

export function swap(first: string, then: string, seconds = readTime(first)): Made {
    return { first, frames: [{ content: then, wait: Math.round(seconds * 1000) }] };
}

export const COMMANDS = ["load", "drama", "decode", "countdown", "boom", "swap"] as const;
export type Command = typeof COMMANDS[number];

export function build(cmd: Command, rest: string): Effect | { error: string; } {
    let text = rest.trim(), prefix = "";
    let seconds = 10;
    if (cmd === "boom") {
        const m = text.match(/^(\d{1,3})s?\s+([\s\S]+)$/);
        if (m) { seconds = Math.min(600, Math.max(3, +m[1])); text = m[2].trim(); prefix = `${m[1]} `; }
    }
    if (cmd === "boom" && /^\d{1,3}s?$/.test(text)) text = "";   // "!boom 5" with no message
    if (!text) return { error: cmd === "swap" ? "Write both messages, like `!swap i love you >> ok`" : `Write a message after it, like \`!${cmd}${cmd === "boom" ? " 10" : ""} i have news\`` };
    if (cmd === "swap") {
        // text = "[seconds] first >> then"; the part after >> is the real message
        const secs = text.match(/^(\d{0,2}(?:\.\d+)?)s?\s+(?=[\s\S]*>>)/);   // 8, 0.1, .5
        const own = secs && secs[1] ? Math.min(60, Math.max(0.1, +secs[1])) : undefined;
        if (secs) text = text.slice(secs[0].length);
        const m = text.match(/^([\s\S]*?)\s*>>\s*([\s\S]*)$/);
        if (!m || !m[1].trim() || !m[2].trim()) return { error: "Write both messages with >> between them, like `!swap i love you >> ok`" };
        const fx: Effect = { ...swap(m[1].trim(), m[2].trim(), own), text: m[2].trim(), prefix: `${secs ? secs[0] : ""}${m[1].trim()} >> ` };
        if (fx.first.length > MAX_LEN || fx.text.length > MAX_LEN) return { error: "That message is too long" };
        return fx;
    }
    const made = cmd === "load" ? load(text) : cmd === "drama" ? drama(text) : cmd === "decode" ? decode(text)
        : cmd === "countdown" ? countdown(text) : boom(text, seconds);
    const fx: Effect = { ...made, text, prefix };
    if ([fx.first, ...fx.frames.map(f => f.content)].some(c => c.length > MAX_LEN)) return { error: "That message is too long for this effect" };
    return fx;
}
