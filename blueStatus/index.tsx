/*
 * BlueStatus, a Vencord user plugin
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * A 5th status: blue. "You will appear blue."
 * - Adds "Blue" to your status menu (under Invisible). Picking it sets you to Online for real, and marks you
 *   as blue on the TypingVerbs server. Picking any other status turns blue off.
 * - Everyone with BlueStatus sees a blue dot instead of a green one on blue people. Everyone else just sees Online.
 * - How the dot gets painted: avatars load from an address with the person's user ID in it, so a stylesheet
 *   colours the "online" dot next to those avatars. No patches to Discord's code, so Discord updates don't break it.
 *   (People with a default Discord avatar have no ID in that address, so their dot stays green.)
 * - Uses the same server and account as TypingVerbs (they share the secret token).
 */

import { addGlobalContextMenuPatch, findGroupChildrenByChildId, GlobalContextMenuPatchCallback, removeGlobalContextMenuPatch } from "@api/ContextMenu";
import { definePluginSettings, Settings } from "@api/Settings";
import { getUserSettingLazy } from "@api/UserSettings";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { AuthenticationStore, React, showToast } from "@webpack/common";

const Native = VencordNative.pluginHelpers.BlueStatus as PluginNative<typeof import("./native")>;
const logger = new Logger("BlueStatus");
const StatusSetting = getUserSettingLazy<string>("status", "status");

const DEFAULT_SERVER = "https://arham-pi.taila1cfdc.ts.net/typing-verbs";
const BLUE = "#3b6cf6";
const CACHE_TTL = 2 * 60_000;   // ask again about someone after 2 minutes
const SCAN_EVERY = 4000;        // look for new avatars on screen every 4 seconds

const settings = definePluginSettings({
    blue: {
        type: OptionType.BOOLEAN,
        description: "Be blue (same as picking Blue in your status menu). Sets you to Online",
        default: false,
        onChange: (on: boolean) => apply(on, quietNext),   // runs whenever it changes (menu, settings, or the plugin itself)
    },
    color: {
        type: OptionType.STRING,
        description: "The blue (any CSS colour). Only changes what you see",
        default: BLUE,
        onChange: () => updateStyle(),
    },
    serverUrl: {
        type: OptionType.STRING,
        description: "Address of the server (the same one as TypingVerbs). Everyone who should see each other's blue needs the same one",
        default: DEFAULT_SERVER,
        onChange: () => { cache.clear(); apply(settings.store.blue, true); },
    },
    token: {
        type: OptionType.STRING,
        description: "Secret that proves this account is yours on the server (shared with TypingVerbs). Don't share it",
        default: "",
        hidden: true,
    },
});

// ---------- the account token, shared with TypingVerbs (same server, same account) ----------
const typingVerbs = () => (Settings.plugins as any).TypingVerbs as { token?: string; } | undefined;
const myToken = () => settings.store.token || typingVerbs()?.token || "";
function saveToken(token: string) {
    settings.store.token = token;
    const tv = typingVerbs();
    if (tv && !tv.token) tv.token = token;   // so TypingVerbs can use this account too
}

// ---------- you ----------
// setBlue changes the setting; the setting's onChange then calls apply (so the settings switch works the same way)
let quietNext = false;
function setBlue(on: boolean, quiet = false) {
    if (settings.store.blue === on) return apply(on, quiet);   // no change, so no onChange: do it here
    quietNext = quiet;
    settings.store.blue = on;
}

let busy = Promise.resolve();
function apply(on: boolean, quiet: boolean) {
    quietNext = false;
    if (on && StatusSetting?.getSetting() !== "online") StatusSetting?.updateSetting("online");
    updateStyle();
    busy = busy.then(() => pushBlue(on, quiet));
}

async function pushBlue(on: boolean, quiet: boolean) {
    const userId = AuthenticationStore.getId();
    const { serverUrl } = settings.store;
    if (!userId || !serverUrl) return;
    try {
        const res = await Native.setBlue(serverUrl, userId, on, myToken());
        if (res.token) saveToken(res.token);
        if (res.status === 200 || res.status === 201) {
            cache.set(userId, { blue: on, at: Date.now() });
            if (!quiet) showToast({ text: on ? "You are now blue 🔵" : "You're not blue anymore", variant: "success" });
        } else if (res.status === 403) {
            showToast({ text: "BlueStatus: the server says this account is claimed with a different token. Ask the server owner to reset it.", variant: "critical" });
        } else if (!quiet) {
            showToast({ text: `BlueStatus: ${res.error ?? `server error ${res.status}`}`, variant: "critical" });
        }
    } catch (e) {
        logger.error("Couldn't save blue:", e);
        if (!quiet) showToast({ text: "BlueStatus: couldn't reach the server (only you see yourself blue for now)", variant: "critical" });
    }
}

// picking another status in Discord turns blue off (checked every few seconds, and when the status menu is used)
function checkStatus() {
    if (settings.store.blue && StatusSetting && StatusSetting.getSetting() !== "online") setBlue(false, true);
}

// ---------- everyone else: who's blue ----------
const cache = new Map<string, { blue: boolean; at: number; }>();
let timer: ReturnType<typeof setInterval> | undefined;
let asking = false;

// user IDs of the avatars on screen: cdn.discordapp.com/avatars/<id>/... and /guilds/<g>/users/<id>/avatars/...
function idsOnScreen() {
    const ids = new Set<string>();
    for (const img of document.querySelectorAll<HTMLImageElement>('img[src*="/avatars/"]')) {
        const m = img.src.match(/\/(?:avatars|users)\/(\d{15,20})\//);
        if (m) ids.add(m[1]);
    }
    return ids;
}

async function scan() {
    checkStatus();
    if (asking || document.hidden) return;
    const me = AuthenticationStore.getId();
    const now = Date.now();
    const ask = [...idsOnScreen()].filter(id => id !== me && !(cache.get(id) && now - cache.get(id)!.at < CACHE_TTL));
    if (!ask.length) return;
    asking = true;
    try {
        for (let i = 0; i < ask.length; i += 50) {
            const batch = ask.slice(i, i + 50);
            const blue = new Set(await Native.getBlue(settings.store.serverUrl, batch));
            for (const id of batch) cache.set(id, { blue: blue.has(id), at: Date.now() });
        }
        updateStyle();
    } catch (e) {
        // server down: try again later, keep what we knew
        for (const id of ask) if (!cache.has(id)) cache.set(id, { blue: false, at: Date.now() - CACHE_TTL + 30_000 });
    } finally {
        asking = false;
    }
}

// ---------- painting the dots ----------
let style: HTMLStyleElement | undefined;
function updateStyle() {
    if (!style) return;
    const ids = [...cache].filter(([, v]) => v.blue).map(([id]) => id);
    const me = AuthenticationStore.getId();
    if (settings.store.blue && me && !ids.includes(me)) ids.push(me);
    const color = settings.store.color || BLUE;
    // the "online" dot sits in the same <svg> as the avatar picture
    style.textContent = ids.map(id =>
        `svg:has(img[src*="/avatars/${id}/"]) rect[mask*="status-online"],` +
        `svg:has(img[src*="/users/${id}/avatars/"]) rect[mask*="status-online"]{fill:${color}!important;color:${color}!important}`
    ).join("\n");
}

// ---------- the status menu ----------
function BlueDot() {
    return (
        <svg width="10" height="10" viewBox="0 0 10 10" style={{ flexShrink: 0 }}>
            <circle cx="5" cy="5" r="5" fill={settings.store.color || BLUE} />
        </svg>
    );
}

// Discord doesn't tell plugins which menu is the status menu, so: any menu with an "invisible" item in it
const menuPatch: GlobalContextMenuPatchCallback = (_navId, children) => {
    const group = findGroupChildrenByChildId("invisible", children, true);
    if (!group || group.some(c => c?.props?.id === "blue-status")) return;
    const i = group.findIndex(c => typeof c?.props?.id === "string" && c.props.id.includes("invisible"));
    const invisible = group[i];
    if (!invisible) return;

    // the other statuses turn blue off when you pick them
    for (let j = 0; j < group.length; j++) {
        const c = group[j];
        const id = c?.props?.id;
        if (typeof id !== "string" || !/online|idle|dnd|invisible/.test(id) || typeof c?.props?.action !== "function") continue;
        const original = c.props.action;
        group[j] = React.cloneElement(c, { action: (e: any) => { if (settings.store.blue) setBlue(false); return original(e); } });
    }

    // a copy of Discord's own Invisible item, so it looks like the others
    const p = invisible.props;
    const blue = React.cloneElement(invisible, {
        id: "blue-status",
        key: "blue-status",
        label: settings.store.blue ? "Blue ✓" : "Blue",
        ...("subtext" in p ? { subtext: "You will appear blue" } : {}),
        ...("icon" in p ? { icon: BlueDot } : {}),
        ...("leadingAccessory" in p ? { leadingAccessory: { type: "icon", icon: BlueDot } } : {}),
        children: undefined,   // Invisible has a submenu ("for 15 minutes"...), Blue doesn't
        action: () => setBlue(true),
    });
    group.splice(i + 1, 0, blue);
};

export default definePlugin({
    name: "BlueStatus",
    description: "A 5th status: blue. Pick \"Blue\" in your status menu (you're Online for real) and everyone with BlueStatus sees you with a blue dot. Uses the TypingVerbs server",
    authors: [{ name: "Arham", id: 0n }],
    settings,

    start() {
        style = document.createElement("style");
        style.id = "vc-blue-status";
        document.head.appendChild(style);
        addGlobalContextMenuPatch(menuPatch);
        timer = setInterval(scan, SCAN_EVERY);
        if (settings.store.blue) setBlue(true, true);   // tell the server again, in case it changed while Discord was closed
        else updateStyle();
    },

    stop() {
        clearInterval(timer);
        removeGlobalContextMenuPatch(menuPatch);
        style?.remove();
        style = undefined;
        cache.clear();
    },
});
