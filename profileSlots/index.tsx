/*
 * ProfileSlots, a Vencord user plugin
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * Save your whole look as a named slot ("normal", "spooky", ...) and switch between slots in one go:
 * avatar, banner, display name and its style (font/effect/colours), decoration, nameplate, server tag,
 * bio, pronouns and profile colours.
 *   !slot save <name>    save how you look right now
 *   !slot <name>         switch to it (your look right before is saved as "before switch", so you can go back)
 *   !slot list           your slots
 *   !slot delete <name>  forget one
 * Or use the list in the plugin's settings. Only you see what these commands answer; nothing gets sent.
 * Only ever changes YOUR OWN profile. Slots are saved on this computer.
 */

import { sendBotMessage } from "@api/Commands";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import definePlugin, { OptionType } from "@utils/types";
import { showToast, useEffect, useState } from "@webpack/common";

import { applySlot, deleteSlot, getSlots, saveSlot, Slot } from "./profile";

const BEFORE = "before switch";
const CMD = /^\s*!slots?(?:\s+([\s\S]*))?$/i;
const NAME_RE = /^[\w .'-]{1,32}$/;

let working = false;
async function switchTo(name: string): Promise<string> {
    if (working) return "Still busy with the last one, wait a moment";
    const slot = (await getSlots())[name.toLowerCase()];
    if (!slot) return `There's no slot called "${name}". \`!slot list\` shows yours`;
    working = true;
    try {
        if (name.toLowerCase() !== BEFORE) await saveSlot(BEFORE);   // so you can always go back
        const failed = await applySlot(slot);
        refreshList();
        return failed.length
            ? `Switched to **${slot.name}**, except: ${failed.join(", ")} (Discord didn't accept those: maybe it needs Nitro, or you don't own that item anymore)`
            : `Switched to **${slot.name}** ✨${name.toLowerCase() !== BEFORE ? ` (\`!slot ${BEFORE}\` goes back)` : ""}`;
    } catch (e: any) {
        return `Couldn't switch: ${e?.body?.message ?? e?.message ?? e}`;
    } finally {
        working = false;
    }
}

async function save(name: string): Promise<string> {
    if (!NAME_RE.test(name)) return "Slot names: 1–32 letters, numbers, spaces";
    if (name.toLowerCase() === BEFORE) return `"${BEFORE}" is made automatically when you switch, pick another name`;
    try {
        const s = await saveSlot(name);
        refreshList();
        return `Saved your current look as **${s.name}** 💾`;
    } catch (e: any) {
        return `Couldn't save: ${e?.message ?? e}`;
    }
}

const describe = (s: Slot) => `**${s.name}**: ${s.globalName ?? "(no display name)"}${s.pronouns ? `, ${s.pronouns}` : ""} · saved ${new Date(s.savedAt).toLocaleDateString()}`;

async function run(args: string): Promise<string> {
    const [first, ...rest] = args.trim().split(/\s+/);
    const restText = rest.join(" ").trim();
    switch ((first ?? "").toLowerCase()) {
        case "":
        case "help":
            return [
                "**ProfileSlots**",
                "`!slot save <name>`: save how you look right now",
                "`!slot <name>`: switch to a saved look",
                "`!slot list`: your slots",
                "`!slot delete <name>`: forget one",
            ].join("\n");
        case "save": return restText ? save(restText) : "Give it a name: `!slot save spooky`";
        case "list": {
            const all = Object.values(await getSlots());
            return all.length ? all.sort((a, b) => b.savedAt - a.savedAt).map(describe).join("\n") : "No slots yet. `!slot save normal` saves how you look now";
        }
        case "delete":
        case "remove": {
            if (!restText) return "Which one? `!slot delete spooky`";
            const ok = await deleteSlot(restText);
            refreshList();
            return ok ? `Forgot **${restText}**` : `There's no slot called "${restText}"`;
        }
        default: return switchTo(args.trim());
    }
}

// ---------- the list in the plugin's settings ----------
let refreshList = () => { };

function SlotList() {
    const [slots, setSlots] = useState<Slot[]>([]);
    const [name, setName] = useState("");
    const [busy, setBusy] = useState(false);
    const load = () => getSlots().then(all => setSlots(Object.values(all).sort((a, b) => b.savedAt - a.savedAt)));
    useEffect(() => { refreshList = load; load(); return () => { refreshList = () => { }; }; }, []);
    const act = async (fn: () => Promise<string>) => {
        setBusy(true);
        const text = await fn();
        setBusy(false);
        showToast({ text: text.replace(/\*\*|`/g, "") });
        load();
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", gap: 8 }}>
                <input
                    value={name}
                    onChange={e => setName(e.currentTarget.value)}
                    placeholder="name for your current look (e.g. normal)"
                    maxLength={32}
                    style={{ flex: 1, padding: "6px 8px", borderRadius: 4, border: "1px solid var(--border-subtle, #444)", background: "var(--input-background, #1e1f22)", color: "var(--text-default, #fff)" }}
                />
                <Button size="small" disabled={busy || !name.trim()} onClick={() => act(async () => { const r = await save(name.trim()); setName(""); return r; })}>
                    Save current look
                </Button>
            </div>
            {slots.length === 0 && <div style={{ opacity: 0.7 }}>No slots yet.</div>}
            {slots.map(s => (
                <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {s.avatar
                        ? <img src={s.avatar} width={32} height={32} style={{ borderRadius: "50%" }} />
                        : <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#5865f2" }} />}
                    <div style={{ flex: 1, color: "var(--text-default, #fff)" }}>
                        <b>{s.name}</b> · {s.globalName ?? "(no display name)"}
                        <div style={{ fontSize: 12, opacity: 0.7 }}>saved {new Date(s.savedAt).toLocaleString()}</div>
                    </div>
                    <Button size="small" disabled={busy} onClick={() => act(() => switchTo(s.name))}>Switch</Button>
                    <Button size="small" variant="dangerSecondary" disabled={busy} onClick={() => act(async () => (await deleteSlot(s.name)) ? `Forgot ${s.name}` : "Already gone")}>Delete</Button>
                </div>
            ))}
        </div>
    );
}

const settings = definePluginSettings({
    slots: {
        type: OptionType.COMPONENT,
        description: "Your saved looks",
        component: () => <SlotList />,
    },
});

export default definePlugin({
    name: "ProfileSlots",
    description: "Save your whole look (avatar, banner, display name + style, decoration, nameplate, server tag, bio, pronouns, colours) as named slots and switch between them: !slot save <name>, !slot <name>, !slot list. Only changes your own profile",
    authors: [{ name: "Arham", id: 0n }],
    settings,

    onBeforeMessageSend(channelId, msg) {
        const m = msg.content.match(CMD);
        if (!m) return;
        run(m[1] ?? "").then(text => sendBotMessage(channelId, { content: text }));
        return { cancel: true };   // the command itself is never sent
    },
});
