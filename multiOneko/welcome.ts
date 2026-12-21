/*
 * The little tutorial after installing, and the feedback card.
 */

export interface Step { title: string; text: string; /** a button that shows it */ show?: [label: string, what: "dress" | "emotes"]; }
const mac = () => /mac/i.test(navigator.platform);
export const steps = (): Step[] => [
    { title: "Hi! This is your animal", text: "It runs after your mouse, naps, and does silly things. Friends who have this plugin see it too, and you see theirs. (So they can tell when you have Discord open. You can turn that off in the settings.)" },
    { title: "Dress it up", text: "Pick an animal, a pattern, clothes, hair, a face... You can come back any time with !dressup", show: ["Try it", "dress"] },
    { title: "Make it do things", text: `${mac() ? "Cmd" : "Ctrl"}-click your animal for all the emotes, games and the shop. Pick a friend at the top to do them together.`, show: ["Show me", "emotes"] },
    { title: "Be nice to the others", text: "Rub your mouse on a friend's animal to pet it. And you all have one Christmas tree to decorate: !emote tree" },
    { title: "That's it!", text: "Need some quiet? !hide 10m. Forgot something? !oneko help. Got an idea? Use the Feedback button in the emote window. Have fun!" },
];

export const MAX_FEEDBACK = 800;   // (a longer link is too long for GitHub)
const ISSUES = "https://github.com/ArhamAkhtarAlam/typing-indicator/issues/new";
/** opens GitHub with it filled in. Nothing is sent until they press the button there */
export function feedbackUrl(text: string, version: number) {
    const line = text.trim().split("\n")[0], url = new URL(ISSUES);
    url.searchParams.set("title", `Oneko: ${line.length > 60 ? `${[...line].slice(0, 57).join("")}...` : line}`);
    url.searchParams.set("body", `${text.trim()}\n\n(MultiplayerOneko v${version})`);
    return url.href;
}
