/*
 * SillySpeak's caveman, pirate and Shakespeare voices, all plain rules (instant, offline).
 * The tsundere voice lives in tsundere.ts (it has more to it: levels and an optional AI).
 *   caveman:     "i'm going to the store, do you want food?" -> "me go store. you want food? Ugh."
 *   pirate:      "hey can you send me the notes"             -> "Ahoy, can ye send me th' notes, matey?"
 *   shakespeare: "are you coming tomorrow?"                  -> "Art thou coming on the morrow? Forsooth!"
 * Links, @mentions, emojis and `code` are never changed.
 */

export type Voice = "caveman" | "pirate" | "shakespeare" | "tsundere";
export const VOICES: Voice[] = ["caveman", "pirate", "shakespeare", "tsundere"];
export const LABELS: Record<Voice, string> = { caveman: "🦴 Caveman", pirate: "🏴‍☠️ Pirate", shakespeare: "🎭 Shakespeare", tsundere: "💢 Tsundere" };

export const MAX_LEN = 2000;

const rand = (n: number) => Math.floor(Math.random() * n);
const pick = <T>(a: T[]) => a[rand(a.length)];
const chance = (p: number) => Math.random() < p;

// word (or phrase) -> what it becomes. Phrases first: they're tried in this order
type Swap = [string, string | string[]];

// keep the original's capitals: "You" -> "Thou", "YOU" -> "THOU"
function keepCase(orig: string, rep: string) {
    if (orig.length > 1 && orig === orig.toUpperCase() && /[A-Z]/.test(orig)) return rep.toUpperCase();
    if (/^[A-Z]/.test(orig)) return rep.charAt(0).toUpperCase() + rep.slice(1);
    return rep;
}

function applySwaps(s: string, swaps: Swap[]) {
    for (const [words, to] of swaps) {
        const re = new RegExp(`(?<![\\w'])(?:${words})(?![\\w'])`, "gi");
        s = s.replace(re, m => keepCase(m, typeof to === "string" ? to : pick(to)));
    }
    return s;
}

// add an ending without doubling punctuation ("later?" + " ugh." -> "later? ugh.")
const endWith = (s: string, tail: string) => (/[.!?]$/.test(s) ? s : s.replace(/[.\s]*$/, "") + ".") + tail;

// "ahoy can ye" -> "ahoy, can ye"
const commaAfter = (s: string, words: string) =>
    s.replace(new RegExp(`(^|[.!?,]\\s+)(${words})(\\s+)(?=[a-z\\uE000])`, "gi"), "$1$2,$3");

// ---------- caveman ----------
const CAVE_SWAPS: Swap[] = [
    // contractions and "I" first, so the rest can be dropped cleanly
    ["i'?m|i am", "me"], ["i'?ll|i will", "me"], ["i'?ve|i have", "me have"], ["i'?d", "me"],
    ["you'?re|youre|you are|ur|u r", "you"], ["they'?re|they are", "they"], ["we'?re|we are", "tribe"],
    ["do you|did you|does it|do they", "you"], ["don'?t|do not|doesn'?t|didn'?t", "no"], ["can'?t|cannot|can not", "no can"], ["won'?t|will not", "no will"],
    ["isn'?t|aren'?t|wasn'?t|weren'?t", "no"], ["it'?s", "it"], ["let'?s", "we"], ["what'?s", "what"], ["that'?s", "that"],
    ["i", "me"], ["my|mine", "me"], ["we|us|our", "tribe"],
    // things cavemen don't have words for
    ["hello|hi|hey|heya|yo|sup|ok|okay", "ugh"], ["bye|goodbye|cya|see ya", "me go now"], ["wanna|want to", "want"],
    ["later", "after sun move"], ["this morning", "this sun up"], ["morning", "sun up"], ["good night|gn", "sleep time"], ["thank you|thanks|thx|tysm|ty", "ugh. thank"],
    ["lol|lmao|lmfao|haha+|xd", "HA HA"], ["omg|wow|whoa", "OOGA"],
    ["phone|iphone", "talk rock"], ["computer|pc|laptop", "magic rock"], ["internet|wifi", "magic air"],
    ["money|cash", "shiny rock"], ["car|bus", "fast rock"], ["house|home|room", "cave"], ["school|class", "learn cave"],
    ["friend|bro|dude|buddy|mate", "tribe friend"], ["friends|guys|everyone|y'?all|yall", "tribe"],
    ["smart", "big brain"], ["stupid|dumb|idiot", "small brain"], ["awesome|great|cool|nice|amazing", "good"],
    ["terrible|awful", "bad"], ["music|song", "drum noise"], ["discord", "talk cave"],
    ["tomorrow|tmrw|tmr", "next sun"], ["today", "this sun"], ["yesterday", "last sun"], ["tonight", "this moon"],
    ["really|very", "much"], ["could", "can"],
    // -ing words that lose an e
    ["coming", "come"], ["having", "have"], ["making", "make"], ["taking", "take"], ["giving", "give"], ["living", "live"],
    ["dying", "die"], ["lying", "lie"], ["using", "use"], ["writing", "write"], ["driving", "drive"], ["leaving", "leave"], ["typing", "type"], ["dancing", "dance"],
];
// words that end in -ing but aren't "doing something" words
const NOT_ING = /^(?:\w*thing|morning|evening|ring|king|sing|bring|spring|string|ceiling|building|ping|wing|swing|sibling|pudding|ding|doing|during|ceiling)$/i;
const CAVE_DROP = /(?<![\w'])(?:a|an|the|is|are|am|was|were|be|been|being|will|would|should|to|of|just)(?![\w'])\s*/gi;

function caveman(s: string) {
    const before = s;
    s = applySwaps(s, CAVE_SWAPS);
    // "playing" -> "play", "running" -> "run"
    s = s.replace(/(?<![\w'])([a-z]{2,}?)([bcdfgklmnprstvz])?\2?ing(?![\w'])/gi, (m, stem, dbl) =>
        NOT_ING.test(m) ? m : stem + (dbl ?? ""));
    s = s.replace(CAVE_DROP, "");
    // long sentences become short ones
    s = s.replace(/,?\s+(?:and|but)\s+(?=\S)/gi, ". ");
    s = s.replace(/\s{2,}/g, " ").replace(/\s+([.,!?])/g, "$1").trim();
    s = s.toLowerCase().replace(/\bha ha\b/g, "HA HA").replace(/\booga\b/g, "OOGA");
    if (chance(0.3)) s = pick(["ugh. ", "oog. ", "ooga booga. "]) + s;
    if (chance(0.5) || s === before.toLowerCase()) s = endWith(s, pick([" ugh.", " oog!", " 🦴", " 🔥", " ugh ugh."]));
    return s;
}

// ---------- pirate ----------
const PIRATE_SWAPS: Swap[] = [
    ["my friends", "me hearties"], ["my friend", "me matey"], ["how are you", "how be ye"], ["are you", "be ye"],
    ["you'?re|youre|you are|ur", "ye be"], ["i'?m|im|i am", "I be"], ["it'?s|it is", "'tis"], ["isn'?t", "be not"],
    ["is|are|am", "be"], ["going", "goin'"], ["doing", "doin'"], ["hello|hi|hey|heya|sup|yo", "ahoy"], ["yes|yeah|yep|yup|ok|okay", "aye"], ["no|nope|nah", "nay"],
    ["thank you|thanks|thx|tysm|ty", "thank ye kindly"], ["bye|cya|goodbye|see ya", "fair winds"],
    ["everyone|guys|y'?all|yall", "ye scallywags"], ["friends", "hearties"], ["friend|bro|dude|buddy|mate", "matey"],
    ["my", "me"], ["your", "yer"], ["you", "ye"], ["money|cash", "doubloons"], ["food|snacks?|lunch|dinner", "grub"],
    ["drink|soda|coffee|juice", "grog"], ["boss|teacher", "cap'n"], ["wow|omg|whoa", "shiver me timbers"],
    ["cool|awesome|nice|great", "shipshape"], ["stupid|idiot|dumb", "bilge-brained"], ["house|home|room", "quarters"],
    ["bathroom|toilet", "head"], ["lol|lmao|haha+", "har har"], ["stop|wait", "avast"], ["steal", "plunder"],
    ["where", "whar"], ["before", "afore"], ["between", "betwixt"], ["over", "o'er"],
    ["the", "th'"], ["for", "fer"], ["of", "o'"], ["and", "an'"],
];

function pirate(s: string) {
    const before = s;
    s = applySwaps(s, PIRATE_SWAPS);
    s = s.replace(/(?<![\w'])(\w{3,})ing(?![\w'])/gi, "$1in'");          // sailing -> sailin'
    if (chance(0.35) && !/^ahoy/i.test(s)) s = pick(["Arr! ", "Yo ho ho! ", "Ahoy! ", "Blimey! "]) + s;
    if (chance(0.55) || s.toLowerCase() === before.toLowerCase()) {
        s = /\?$/.test(s) ? s.replace(/\?$/, pick([", matey?", ", ye scallywag?"]))
            : s.replace(/[.!\s]*$/, "") + pick([", matey!", "! Arr!", "! Yarr!", ", ye scallywag!", "! 🏴‍☠️"]);
    }
    return s;
}

// ---------- shakespeare ----------
// verbs that get "thou ___est" / "it ___eth"
const BARD_VERBS = "know|think|see|say|like|love|hate|need|mean|go|come|get|look|play|feel|hear|speak|understand|remember|forget|seem|make|take|keep|work|sound|break|lag|win|lose|suck";
const BARD_SWAPS: Swap[] = [
    ["how are you", "how fare thee"], ["are you", "art thou"], ["you'?re|youre|you are|ur", "thou art"],
    ["do you", "dost thou"], ["did you", "didst thou"], ["can you", "canst thou"], ["will you", "wilt thou"],
    ["have you", "hast thou"], ["you have", "thou hast"], ["you do", "thou dost"], ["you will", "thou wilt"],
    ["you can", "thou canst"], ["you don'?t", "thou dost not"], ["it'?s|it is", "'tis"], ["it was", "'twas"],
    ["i think", "methinks"], ["i don'?t know|idk|i dunno", "I know not"], ["don'?t", "do not"], ["can'?t", "cannot"],
    ["won'?t", "will not"], ["i'?m|im", "I am"], ["wanna|want to", "wish to"], ["want", "desire"],
    ["good ?night|gn", "good night"],
    ["(?:i'?m |i am )?(?:really |so |very )?sorry", "I beg thy pardon"],
    ["hello|hi|hey|heya|sup|yo", "good morrow"], ["bye|goodbye|cya|see ya", "fare thee well"],
    ["please|pls|plz", "prithee"], ["thank you|thanks|thx|tysm|ty", "I thank thee"],
    ["yes|yeah|yep|yup", "aye"], ["no|nope|nah", "nay"], ["ok|okay|alright", "'tis well"],
    ["lol|lmao|haha+|xd", "ha! most droll"], ["omg|wow|whoa", "by my troth"], ["brb|afk", "I shall return anon"],
    ["maybe|perhaps", "perchance"], ["really", "verily"], ["very", "most"], ["why", "wherefore"],
    ["here", "hither"], ["before", "ere"], ["often", "oft"], ["soon|later", "anon"], ["nothing", "naught"],
    ["tomorrow|tmrw|tmr", "on the morrow"], ["tonight", "this night"], ["house|home", "dwelling"],
    ["friends|guys|everyone|y'?all|yall", "good gentles"], ["friend|bro|dude|buddy|mate", "good sir"],
    ["idiot", "knave"], ["stupid|dumb", "foolish"], ["cool|awesome|nice|great|amazing", "most excellent"],
    ["laggy", "sluggish"], ["money|cash", "coin"], ["does", "doth"], ["has", "hath"],
    ["says", "saith"], ["goes", "goeth"],
    [`you(?= (?:${BARD_VERBS})\\b)`, "thou"],   // "you know" -> "thou know", then "knowest" below
    ["yours", "thine"], ["your", "thy"], ["you|u", "thee"],
];

// thou know -> thou knowest, thou say -> thou sayest
const thouVerb = (v: string) => ({ say: "sayest", go: "goest", see: "seest" } as Record<string, string>)[v.toLowerCase()] ?? v.replace(/e$/, "") + "est";

// endings that fit the mood of the message
const ENDINGS = {
    sad: ["O, cruel fate!", "Alack the day!", "Woe is me!", "Fie upon it!"],
    happy: ["Huzzah!", "Joy unbounded!", "'Tis a glorious day!"],
    insult: ["Thy wit doth wander lost!", "Thy ignorance wounds me deeply.", "Out, out, thou fool!"],
    question: ["Speak!", "Pray, tell!", "Answer me, I beseech thee!"],
    plain: ["Forsooth!", "'Tis so!", "Mark my words!", "So be it!"],
};
const SAD = /\b(?:dying|dead|died|lag|laggy|sluggish|tired|sad|hate|lost|lose|broke|broken|bad|sucks?|worst|sick|cry|crying|ugh|failed?|late)\b/i;
const HAPPY = /\b(?:won|win|yay|love|excellent|thank|thee kindly|happy|glad|finally|passed|got \d+|huzzah)\b/i;
const INSULT = /\b(?:foolish|knave|fool)\b/i;

function shakespeare(s: string) {
    s = applySwaps(s, BARD_SWAPS);
    s = s.replace(new RegExp(`(?<![\\w'])(thou) (${BARD_VERBS})(?![\\w'])`, "gi"), (_, t, v) => `${t} ${thouVerb(v)}`);
    s = s.replace(/(?<![\w'])(he|she|it|this|that) (works|keeps|looks|seems|sounds|makes|takes|comes|feels|gets|needs|wants|knows|thinks|loves|hates|lags|breaks|sucks|keeps)(?![\w'])/gi,
        (_, who, v) => `${who} ${v.toLowerCase() === "makes" ? "maketh" : v.toLowerCase() === "takes" ? "taketh" : v.toLowerCase() === "comes" ? "cometh" : v.slice(0, -1) + "eth"}`);
    // "thee just do not get it" -> "thou just dost not get it", "thee really know" -> "thou really knowest"
    s = s.replace(/(?<![\w'])thee (just|really|never|always|still|even|literally) do not(?![\w'])/gi, (m, adv) => keepCase(m, `thou ${adv} dost not`));
    s = s.replace(new RegExp(`(?<![\\w'])thee (just|really|never|always|still|even|literally) (${BARD_VERBS})(?![\\w'])`, "gi"), (m, adv, v) => keepCase(m, `thou ${adv} ${thouVerb(v)}`));
    s = s.replace(/(?<![\w'])thy(?=\s+[aeiou])/gi, m => keepCase(m, "thine"));   // thine eyes

    const mood = /\?$/.test(s) ? "question" : INSULT.test(s) ? "insult" : SAD.test(s) ? "sad" : HAPPY.test(s) ? "happy" : "plain";
    if (chance(0.35) && !/^(?:good morrow|methinks|I know not)/i.test(s)) {
        const openers = mood === "sad" ? ["Alas, ", "O, "] : mood === "happy" ? ["Hark! ", "Lo, "] : ["Hark! ", "Lo, ", "Pray, "];
        s = pick(openers) + s.replace(/^[A-Z](?![A-Z'])/, c => c.toLowerCase());
    }
    if (/good night/i.test(s)) return endWith(s, " Parting is such sweet sorrow.");
    if (chance(0.8)) {
        const first = s.split(/[\s,!]/)[0];   // don't start and end with the same word ("O, ... O, cruel fate!")
        const endings = ENDINGS[mood].filter(e => !e.startsWith(first + ",") && !e.startsWith(first + " "));
        s = endWith(s.replace(/[.\s]*$/, "") + (/[!?]$/.test(s) ? "" : "!"), " " + pick(endings.length ? endings : ENDINGS[mood]));
    }
    return s;
}

// ---------- shared ----------
// things that must never change: code blocks, `code`, links, <@mentions>/<:emojis:>/<#channels>, :emoji:
const PROTECT = /```[\s\S]*?```|`[^`]*`|https?:\/\/\S+|<[^<>\s]+>|:[a-z0-9_+-]+:/gi;
const HOLE = /(\d+)/g;

export function speak(input: string, voice: Exclude<Voice, "tsundere">) {
    const kept: string[] = [];
    let s = input.replace(PROTECT, m => `${kept.push(m) - 1}`).trim();
    if (!/[a-z]/i.test(s.replace(HOLE, ""))) return input;   // only links/emojis/code

    s = voice === "caveman" ? caveman(s) : voice === "pirate" ? pirate(s) : shakespeare(s);
    s = commaAfter(s, voice === "caveman" ? "ugh|oog" : voice === "pirate" ? "ahoy|aye|nay|har har|shiver me timbers|avast|fair winds"
        : "good morrow|aye|nay|'tis well|ha! most droll|by my troth|prithee|fare thee well");
    if (voice !== "caveman") s = s.replace(/(^|[^\w'-])i(?=$|[\s',.!?])/g, "$1I");   // "i" -> "I"

    // capital letters where sentences start (cavemen don't do capitals); before code/links come back, so those are never touched
    if (voice !== "caveman") s = s.replace(/(^|[.!?]\s+|\n)('?)([a-z])/g, (_, before, q, c) => before + q + c.toUpperCase());
    s = s.replace(HOLE, (_, i) => kept[+i]);
    return s.length > MAX_LEN || !s.trim() ? input : s;
}
