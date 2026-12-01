/*
 * The tsundere translator itself: plain rules, no AI, so it's instant and works offline.
 *   "can you send me the notes"  -> "C-can you send me the notes? N-not that I need you to or anything!"
 *   "i finished my homework"     -> "I-I finished my homework. N-not that I want you to be impressed or anything!"
 * Each sentence is handled on its own: a known phrase (thanks, sorry, miss you...) gets its own line,
 * otherwise it looks at what kind of sentence it is (question, request, feeling, bragging) so the
 * meaning stays the same: a tsundere denies it, but you can still tell what they mean.
 * Links, @mentions, emojis and `code` are never changed.
 */

export type Level = "low" | "medium" | "high";

const LEVELS: Record<Level, { stutter: number; opener: number; closer: number; blush: number; }> = {
    low: { stutter: 0.25, opener: 0.1, closer: 0.3, blush: 0.05 },
    medium: { stutter: 0.45, opener: 0.2, closer: 0.5, blush: 0.15 },
    high: { stutter: 0.8, opener: 0.4, closer: 0.8, blush: 0.35 },
};

export const MAX_LEN = 2000;

const rand = (n: number) => Math.floor(Math.random() * n);
const pick = <T>(a: T[]) => a[rand(a.length)];
const chance = (p: number) => Math.random() < p;

// "H-hello", "I-I"
export function stutter(w: string) {
    const c = w[0];
    if (!c || !/[a-z]/i.test(c) || w[1] === "-") return w;
    if (w.length === 1) { const C = c.toLowerCase() === "i" ? "I" : c; return `${C}-${C}`; }
    return `${c}-${c.toLowerCase()}${w.slice(1)}`;
}

type Out = (g: string[]) => string;
const R = "([^.!?\\n]*)";                       // the rest of the sentence ("i miss you so much" keeps " so much")
const YOU = "(?:you|u|ya)";
const IM = "(?:i'?m|im|i am)";
const YOURE = "(?:you'?re|youre|ur|you are|u r|u are)";
const rule = (src: string, ...outs: Out[]): [RegExp, Out[]] => [new RegExp(src, "i"), outs];

// whole-sentence phrases, most specific first. g[1], g[2]... are the matched parts
const RULES: [RegExp, Out[]][] = [
    // ---- feelings about the other person
    rule(`\\bi (?:really |rly |kinda )?love ${YOU}\\b${R}|\\bily(?:sm)?\\b${R}`,
        g => `I-it's not like I love you${g[0]} or anything!! ...b-but I do. Hmph.`,
        g => `D-don't get the wrong idea! I just... l-love you${g[0]}. A little. Baka!`),
    rule(`\\bi (?:really |rly |kinda )?like ${YOU}\\b${R}`,
        g => `I-it's not like I like you${g[1]} or anything! ...m-maybe a little`,
        g => `I d-don't like you${g[1]}! ...okay, maybe I do. Don't make it weird!`),
    rule(`\\bi miss(?:ed)? ${YOU}\\b${R}`,
        g => `I-it's not like I missed you${g[1]} or anything!`,
        g => `I didn't miss you${g[1]}, baka! ...okay, maybe a little`),
    rule(`\\b(?:thank you|thanks|thank u|thx|tysm|ty)\\b${R}`,
        g => `I-it's not like I'm thankful or anything... b-but thanks${g[1]}`,
        g => `Th-thanks${g[1]}, I guess... don't make it a big deal!`,
        g => `Hmph. Thanks${g[1]}. Not that I needed your help`),
    rule(`\\b(?:${IM} |im )?(?:so |really )?sorry\\b${R}`,
        g => `F-fine, I'm sorry${g[1]}! Happy now?!`,
        g => `S-sorry${g[1]}... it's not like I feel bad or anything!`),
    rule(`\\b${YOURE} (?:so |really |rly |very )?(cute|pretty|hot|beautiful|handsome|adorable|sweet|nice|cool|funny|smart|kind|amazing|the best)\\b${R}`,
        g => `Y-you're... kinda ${g[1]}${g[2]}. N-not that I care!`,
        g => `W-whatever, you're ${g[1]}${g[2]} I guess. Don't let it go to your head!`),
    rule(`\\b${YOURE} (?:so |such an? |really )?(stupid|dumb|an idiot|idiot|annoying|weird)\\b${R}`,
        g => `You're so ${g[1].replace(/^an /, "")}${g[2]}, baka!`,
        g => `Ugh, you're ${g[1]}${g[2]}! ...b-but whatever`),
    rule(`\\b(?:are ${YOU}|${YOU}) (?:ok|okay|alright|good|fine)\\b${R}`,
        g => `A-are you okay${g[0]}? I-it's not like I was worried, baka!`,
        g => `Y-you're okay, right${g[0]}? ...I'm just asking! Not because I care!`),

    // ---- your own feelings
    rule(`\\b${IM} (?:so |really |rly |very )?(happy|glad|excited)\\b${R}`,
        g => `I'm n-not ${g[1]}${g[2]} or anything! ...okay, maybe a little`,
        g => `It's not like I'm ${g[1]}${g[2]} or anything... hmph`),
    rule(`\\b${IM} (?:so |really |rly |very |kinda )?(tired|sad|sick|bored|hungry|sleepy|stressed|cold|lonely)\\b${R}`,
        g => `I'm j-just a little ${g[1]}${g[2]}, okay? D-don't worry about me, baka!`,
        g => `Hmph, I'm ${g[1]}${g[2]}. It's not like I want you to cheer me up or anything!`),
    rule(`\\bi (?:really |rly )?(?:like|love) (?!${YOU}\\b)${R}`,
        g => `I-it's not like I like ${g[1].trim()} or anything... it's just really good, okay?!`,
        g => `I l-like ${g[1].trim()}. Got a problem with that?!`),
    rule(`\\bi (?:really |rly )?hate ${R}`,
        g => `I h-hate ${g[1].trim()}! And I'm NOT overreacting!`,
        g => `Ugh, I hate ${g[1].trim()}. Hmph!`),

    // ---- asking and inviting (stays a question)
    rule(`\\b(?:(?:i|do you|do u|u|you|d?ya) )?(?:wanna|want to|wan) (play|hang out|call|vc|talk|game|watch)\\b${R}`,
        g => `I-it's not like I wanna ${g[1]}${g[2]} with you or anything... b-but are you free?`,
        g => `Y-you wanna ${g[1]}${g[2]}? I-I guess I could. Not like I was waiting for you to ask!`),
    rule(`^i (?:really |rly )?(want|wanna|need) ${R}`,
        g => `I-it's not like I ${g[1].replace("wanna", "want")} ${g[2].trim()} or anything... b-but I do. Hmph.`,
        g => `I ${stutter(g[1].replace("wanna", "want"))} ${g[2].trim()}. D-don't ask why!`),
    rule(`^(?:hey |yo |ok |okay )?let'?s ${R}`,
        g => `F-fine, let's ${g[1].trim()}. But only because I'm bored!`,
        g => `L-let's ${g[1].trim()}! It's not like I really want to or anything!`),
    rule(`^(?:hey |yo |pls |please )?(can|could|will|would) ${YOU} ${R}`,
        g => `${stutter(cap(g[1]))} you ${g[2].trim()}? N-not that I need you to or anything!`,
        g => `It's not like I need it, but... ${g[1].toLowerCase()} you ${g[2].trim()}? Hmph.`),
    rule(`^(?:pls|please|plz) ${R}`,
        g => `P-please ${g[1].trim()}... it's not like I'm begging or anything!`),
    rule(`\\bhelp me\\b${R}`,
        g => `H-help me${g[0]}! ...n-not that I can't do it myself!`),
    rule(`\\b(?:where (?:are|r) ${YOU}|where ${YOU} at|wya)\\b${R}`,
        g => `W-where are you${g[0]}?! N-not that I was waiting or anything!`),
    rule(`\\b(?:what (?:are|r) ${YOU} doing|wyd|wut u doin)\\b${R}`,
        g => `W-what are you doing${g[0]}? J-just asking, it's not like I care!`),

    // ---- bragging and losing
    rule(`^i (?:just )?(got|bought)\\b${R}`,
        g => `I-I ${g[1]}${g[2]}. N-not that I'm showing off or anything!`,
        g => `Hmph, I ${g[1]}${g[2]}. Don't be jealous, baka!`),
    rule(`^i (?:just )?(finished|did|made|won|beat|passed|cooked|drew|built|fixed|learned|aced|reached)\\b${R}`,
        g => `I-I ${g[1]}${g[2]}. N-not that I want you to be impressed or anything!`,
        g => `Hmph, I ${g[1]}${g[2]}. Obviously. It's not like it was hard!`),
    rule(`^i (?:just )?(lost|failed|died|fell)\\b${R}`,
        g => `I ${g[1]}${g[2]}... i-it's not like I care! It was a fluke!`),

    // ---- little words
    rule(`^(?:gg|ggs|good game)\\b${R}`,
        () => `G-gg. You were... okay, I guess`),
    rule(`\\b(?:congrats|congratulations|grats)\\b${R}`,
        g => `C-congrats${g[0]}... it's not like I'm proud of you or anything!`),
    rule(`\\b(?:happy birthday|hbd|happy bday)\\b${R}`,
        g => `H-happy birthday${g[0]}... d-don't think I remembered because I care!`),
    rule(`^(?:brb|be right back|afk)\\b${R}`,
        () => `B-be right back! Don't miss me or anything!`),
    rule(`^(?:idk|i don'?t know|i dunno|dunno)\\b${R}`,
        g => `I-I don't know${g[0]}, okay?! Stop asking!`),
    rule(`^(?:nvm|never ?mind)\\b${R}`,
        () => `N-never mind! Forget I said anything, baka!`),
    rule(`\\b(?:good ?night|gn|nini|night night)\\b${R}`,
        g => `G-goodnight${g[0]}... sleep well or whatever, baka`,
        g => `Night${g[0]}. It's not like I'll be thinking about you!`),
    rule(`\\b(?:good morning|gm)\\b${R}|^morning\\b${R}`,
        () => `M-morning. It's not like I was waiting for you to wake up!`,
        () => `Hmph, you're finally awake`),
    rule(`\\b(?:bye+|cya|goodbye|see ya)\\b${R}`,
        g => `B-bye${g[0]}! It's not like I'll miss you or anything!`,
        () => `Hmph, leaving already? ...bye, I guess`),
    rule(`^(?:lol|lmao|lmfao|rofl|haha+|hehe+|xd)+[\\s!]*$`,
        () => `It's n-not THAT funny! ...pfft`,
        () => `Hmph, don't make me laugh`),
];
// g[0] = the rest of the sentence (the last group that matched), g[1], g[2]... = each group
function groups(m: RegExpMatchArray) {
    const caps = m.slice(1).map(x => x === undefined ? x : bigI(x));
    return [[...caps].reverse().find(x => x !== undefined) ?? "", ...caps.map(x => x ?? "")];
}

// at the very start of a message; whatever follows is translated as its own sentence
const STARTERS: [RegExp, string[]][] = [
    [/^(?:hi+|hey+|hello+|heyo|yo|hai|sup|wsg)\b[\s,!]*/i, ["H-hmph. Hi, I guess. ", "O-oh, it's you. Hi. ", "W-what do you want? ...hi. "]],
    [/^(?:yes|yeah|yea|yep|yup|ok|okay|okie|k|sure|fine)\b[\s,!]*/i, ["F-fine, whatever! ", "It's not like I'm agreeing because of you! "]],
    [/^(?:no|nah|nope)\b[\s,!]*/i, ["N-no way, baka! ", "Hmph! No! "]],
];

const QUESTION_WORDS = /^(?:who|what|when|where|why|how|which|are|is|do|does|did|can|could|will|would|should|have|has|r|u|wanna)\b|\b(?:did|do|are|can|could|will|have) (?:you|u)\b/i;
const OPENERS = ["Hmph. ", "W-well... ", "Ugh, fine. "];
const TAGS = [" Hmph.", " ...baka.", " Whatever."];
const QUESTION_TAGS = [" J-just asking!", " N-not that I care or anything!", " ...answer me, baka!"];
const BLUSHES = [" (⁄ ⁄>⁄ ▽ ⁄<⁄ ⁄)", " (￣^￣)", " >///<", " (,,>﹏<,,)", " 😤", " 💢"];

// things that must never change: code blocks, `code`, links, <@mentions>/<:emojis:>/<#channels>, :emoji:
const PROTECT = /```[\s\S]*?```|`[^`]*`|https?:\/\/\S+|<[^<>\s]+>|:[a-z0-9_+-]+:/gi;
const HOLE = /(\d+)/g;
// "i" on its own -> "I"
const bigI = (s: string) => s.replace(/(^|[^\w'-])i(?=$|[\s',.!?])/g, "$1I");
const cap = (s: string) => s.replace(/^[a-z]/, c => c.toUpperCase());

export function tsundere(input: string, level: Level = "medium") {
    return translate(input, level).text;
}

// known = the rules had a phrase for every sentence (so no AI needed); false = some sentence only got stutters and a tag
export function translate(input: string, level: Level = "medium"): { text: string; known: boolean; } {
    const lv = LEVELS[level] ?? LEVELS.medium;
    const kept: string[] = [];
    const lock = (s: string) => `${kept.push(s) - 1}`;
    let s = input.replace(PROTECT, lock);
    // only links/emojis/code: leave it alone
    if (!/[a-z]/i.test(s.replace(HOLE, ""))) return { text: input, known: true };

    s = s.trim();
    let starter = "";
    for (const [re, outs] of STARTERS) {
        const m = s.match(re);
        if (m && (m[0].length < s.length || /^(?:hi+|hey+|hello+|yes|yeah|ok|okay|no|nah|nope|sure|fine|k|yep|yup|sup|yo)$/i.test(s))) {
            starter = pick(outs);
            s = s.slice(m[0].length);
            break;
        }
    }

    // split into sentences (keeping line breaks)
    const parts = s.match(/[^.!?\n]+[.!?]*|[.!?]+|\n+/g) ?? [];
    const sentences = parts.filter(p => /[a-z]/i.test(p) && !/^\n+$/.test(p));
    const last = sentences[sentences.length - 1];
    let anyHit = false, unknown = false;

    const out = parts.map(p => {
        if (/^\n+$/.test(p)) return p;
        const body = p.replace(/[.!?]+$/, "").trim();
        const punct = p.slice(p.replace(/[.!?]+$/, "").length);
        if (!/[a-z]/i.test(body.replace(HOLE, ""))) return p.trim();

        for (const [re, outs] of RULES) {
            const m = body.match(re);
            if (!m) continue;
            anyHit = true;
            const before = body.slice(0, m.index).trim();
            const said = pick(outs)(groups(m)).replace(/\s+([,!?]|\.(?!\.))/g, "$1");
            // anything before the phrase stays as its own sentence: "check this link. Th-thanks..."
            return (before ? `${before}${/[,.!?]$/.test(before) ? "" : "."} ` : "") + lock(said);
        }

        // no phrase: keep the words, just say it tsundere
        unknown = true;
        const question = punct.includes("?") || QUESTION_WORDS.test(body);
        let t = chance(lv.stutter) ? body.replace(/^[a-z][a-z']*/i, stutter) : body;
        t += punct || (question ? "?" : "");
        const changed = t !== body + punct;
        if (p === last && (chance(lv.closer) || (!changed && !starter && !anyHit))) {
            if (!/[.!?]$/.test(t)) t += ".";
            t += pick(question ? QUESTION_TAGS : TAGS);
        }
        return t;
    });

    s = out.join(" ").replace(/ *\n */g, "\n").replace(/ {2,}/g, " ").trim();
    if (!starter && !anyHit && sentences.length === 1 && chance(lv.opener)) s = pick(OPENERS) + s.replace(/^([A-Z])(?![A-Z-'])/, c => c.toLowerCase());
    s = starter + s;

    s = bigI(s);
    // a rule's line already ends with ! or ?, so drop the "?" or "." that ended your sentence after it
    s = s.replace(/(\d+)[.!?]+/g, (m, i) => /[.!?]\s*$/.test(kept[+i]) ? `${i}` : m);
    // capital letters where sentences start (not after "..."); before the code/links come back, so they're never touched
    s = s.replace(/(^|(?<!\.)[.!?]\s+|\n)([a-z])/g, (_, before, c) => before + c.toUpperCase());
    // restore twice: a rule's line can hold a protected link/emoji
    s = s.replace(HOLE, (_, i) => kept[+i]).replace(HOLE, (_, i) => kept[+i]).trim();
    if (chance(lv.blush)) s += pick(BLUSHES);
    return { text: s.length > MAX_LEN ? input : s, known: !unknown };
}
