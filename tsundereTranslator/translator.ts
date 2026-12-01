/*
 * The tsundere translator itself: plain rules, no AI, so it's instant and works offline.
 *   "thanks for helping me" -> "I-it's not like I'm thankful or anything... b-but thanks for helping me. Baka!"
 * Links, @mentions, emojis and `code` are never changed.
 */

export type Level = "low" | "medium" | "high";

const LEVELS: Record<Level, { stutter: number; opener: number; closer: number; blush: number; }> = {
    low: { stutter: 0.25, opener: 0.1, closer: 0.3, blush: 0.05 },
    medium: { stutter: 0.45, opener: 0.25, closer: 0.55, blush: 0.15 },
    high: { stutter: 0.8, opener: 0.45, closer: 0.85, blush: 0.35 },
};

export const MAX_LEN = 2000;

const rx = (src: string) => new RegExp(src, "gi");
const rand = (n: number) => Math.floor(Math.random() * n);
const pick = <T>(a: T[]) => a[rand(a.length)];
const chance = (p: number) => Math.random() < p;

// "H-hello", "I-I"
export function stutter(w: string) {
    const c = w[0];
    if (!/[a-z]/i.test(c) || w[1] === "-") return w;
    return w.length === 1 ? `${c}-${c}` : `${c}-${c.toLowerCase()}${w.slice(1)}`;
}

// each rule: a pattern and what it turns into ($1, $2... are the matched parts)
// order matters: the more specific ones come first
const R = "([^.!?\\n]*)";   // the rest of the sentence, so "i miss you so much" keeps the "so much"
const RULES: [RegExp, string[]][] = [
    [rx(`\\bi (?:really |rly )?love (?:you|u)\\b${R}`), [
        "I-it's not like I love you$1 or anything!! ...b-baka",
        "D-don't get the wrong idea! I just... maybe... l-love you$1. A little. Hmph!",
    ]],
    [rx(`\\bi (?:really |rly )?like (?:you|u)\\b${R}`), [
        "I-it's not like I like you$1 or anything!",
        "I d-don't like you$1! ...m-maybe a little",
    ]],
    [rx(`\\bi miss(?:ed)? (?:you|u)\\b${R}`), [
        "I-it's not like I missed you$1 or anything!",
        "I didn't miss you$1, baka! ...okay maybe a little",
    ]],
    [rx(`\\b(?:thank you|thanks|thank u|thx|tysm|ty)\\b${R}`), [
        "I-it's not like I'm thankful or anything... b-but thanks$1",
        "Th-thanks$1, I guess... don't make it a big deal!",
        "Hmph. Thanks$1. Not that I needed your help",
    ]],
    [rx(`\\b(?:i'?m |im |i am )?sorry\\b${R}`), [
        "F-fine, I'm sorry$1! Happy now?!",
        "S-sorry$1... it's not like I feel bad or anything!",
    ]],
    [rx(`\\b(?:you'?re|youre|ur|you are|u r) (?:so |really |rly )?(cute|pretty|hot|beautiful|handsome|adorable|sweet|nice|cool|funny|smart)\\b${R}`), [
        "y-you're... kinda $1$2. N-not that I care!",
        "w-whatever, you're $1$2 I guess. Don't let it go to your head!",
    ]],
    [rx(`\\b(?:you'?re|youre|ur|you are|u r) (?:so |such an? )?(?:stupid|dumb|an idiot|idiot)\\b`), [
        "you're such a BAKA",
        "you're an idiot, baka!",
    ]],
    [rx(`\\b(?:i'?m|im|i am) (?:so |really |rly )?(happy|glad|excited)\\b${R}`), [
        "I'm n-not $1$2 or anything!",
        "it's not like I'm $1$2 or anything...",
    ]],
    [rx(`\\bi like (?!(?:you|u)\\b)${R}`), [
        "I d-don't like $1 or anything!",
        "it's not like I like $1...",
    ]],
    [rx(`\\b(?:(?:i|do you|do u|u) )?(?:wanna|want to|wan) (play|hang out|call|vc|talk|game)\\b${R}`), [
        "it's not like I wanna $1$2 with you or anything... b-but I'm free",
        "y-you can $1$2 with me. If you want. Whatever!",
    ]],
    [rx(`\\bi (?:want|wanna) ${R}`), [
        "it's not like I want $1 or anything!",
        "I d-don't really want $1... b-but okay",
    ]],
    [rx(`\\b(?:good ?night|gn|nini|night night)\\b`), [
        "g-goodnight... sleep well or whatever, baka",
        "night. It's not like I'll be thinking about you!",
    ]],
    [rx(`\\b(?:good morning|gm)\\b|^morning\\b`), [
        "m-morning. It's not like I was waiting for you to wake up!",
        "hmph, you're finally awake",
    ]],
    [rx(`\\b(?:bye+|cya|goodbye)\\b`), [
        "b-bye! It's not like I'll miss you or anything!",
        "hmph, leaving already? ...bye, I guess",
    ]],
    [rx(`\\b(?:lol|lmao|lmfao|rofl|haha+|hehe+|xd)\\b`), [
        "it's n-not THAT funny! ...pfft",
        "hmph, don't make me laugh",
    ]],
    [rx(`\\b(?:ily|ilysm)\\b`), [
        "I-it's not like I love you or anything!!",
    ]],
    // at the very start; whatever follows becomes its own sentence
    [rx(`^(?:hi+|hey+|hello+|heyo|yo|hai)\\b[\\s,.!]*`), [
        "h-hmph. Hi, I guess. ",
        "o-oh, it's you. Hi. ",
        "w-what do you want? ...hi. ",
    ]],
    [rx(`^(?:yes|yeah|yea|yep|yup|ok|okay|okie|k|sure)\\b[\\s,.!]*`), [
        "f-fine, whatever! ",
        "it's not like I'm agreeing because of you! ",
    ]],
    [rx(`^(?:no|nah|nope)\\b[\\s,.!]*`), [
        "n-no way, baka! ",
        "hmph! No! ",
    ]],
];

const OPENERS = ["Hmph. ", "W-well... ", "It's not like I care, but ", "Ugh, fine. ", "Baka... "];
const CLOSERS = [" Baka!", " Hmph!", " D-don't get the wrong idea!", " ...baka", " It's not like I did it for you!", " Hmph."];
const BLUSHES = [" (⁄ ⁄>⁄ ▽ ⁄<⁄ ⁄)", " (￣^￣)", " >///<", " (,,>﹏<,,)", " 😤", " 💢"];

// things that must never change: code blocks, `code`, links, <@mentions>/<:emojis:>/<#channels>, :emoji:
const PROTECT = /```[\s\S]*?```|`[^`]*`|https?:\/\/\S+|<[^<>\s]+>|:[a-z0-9_+-]+:/gi;
const HOLE = /(\d+)/g;

export function tsundere(input: string, level: Level = "medium") {
    const lv = LEVELS[level] ?? LEVELS.medium;
    const kept: string[] = [];
    let s = input.replace(PROTECT, m => `${kept.push(m) - 1}`);
    // only links/emojis/code: leave it alone
    if (!/[a-z]/i.test(s.replace(HOLE, ""))) return input;

    let hit = false;
    for (const [re, outs] of RULES) {
        s = s.replace(re, (...args) => {
            hit = true;
            const groups = args.slice(1, -2) as (string | undefined)[];
            const out = pick(outs).replace(/\$(\d)/g, (_, n) => groups[n - 1] ?? "");
            return `\uE000${kept.push(out) - 1}\uE001`;   // locked, so later rules don't translate it again
        });
    }

    // stutter the first word of some sentences (rule results already have their own)
    s = s.replace(/(^|[.!?]\s+|\n)([a-z][a-z']*)/gi, (_, before, word) =>
        before + (chance(lv.stutter) ? stutter(word) : word));

    // "...whatever!" + the "?" that ended your sentence -> drop the extra punctuation
    s = s.replace(/\uE000(\d+)\uE001[.!?]+/g, (m, i) => /[.!?]\s*$/.test(kept[+i]) ? `\uE000${i}\uE001` : m);
    // restore twice: a rule result can hold a protected link/emoji
    s = s.replace(HOLE, (_, i) => kept[+i]).replace(HOLE, (_, i) => kept[+i]);

    s = s.trim();
    if (!hit && chance(lv.opener)) s = pick(OPENERS) + s.replace(/^([A-Z])(?![A-Z-])/, c => c.toLowerCase());
    // capital letters where sentences start
    s = s.replace(/(^|(?<!\.)[.!?]\s+)([a-z])/g, (_, before, c) => before + c.toUpperCase());
    if (chance(hit ? lv.closer / 2 : lv.closer)) {
        s = /[!?~)>]$|\p{Extended_Pictographic}$/u.test(s) ? s : s.replace(/\.*$/, ".");
        s += pick(CLOSERS);
    }
    if (chance(lv.blush)) s += pick(BLUSHES);

    return s.length > MAX_LEN ? input : s;
}
