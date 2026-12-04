/*
 * BlueStatus, a Vencord user plugin
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * A 5th status: blue. "You will appear blue."
 * - Adds "Blue" to your status menu (under Invisible). Picking it sets you to Online for real, and marks you
 *   as blue on the TypingVerbs server. Picking any other status turns blue off.
 * - While you're blue, your real profile picture gets a blue tint, for everyone on Discord (avatar.ts).
 *   Your original is saved on this computer and put back when you stop being blue.
 * - Everyone with BlueStatus sees a blue dot instead of a green one on blue people. Everyone else just sees Online.
 * - How the dot gets painted: avatars load from an address with the person's user ID in it. For each blue
 *   person's avatar on screen, the plugin finds the "online" dot next to it and tags it, and a stylesheet colours
 *   tagged dots. No patches to Discord's code, so Discord updates are less likely to break it.
 *   (People with a default Discord avatar have no ID in that address, so their dot stays green.)
 * - Uses the same server and account as TypingVerbs (they share the secret token).
 */

import { addGlobalContextMenuPatch, findGroupChildrenByChildId, GlobalContextMenuPatchCallback, removeGlobalContextMenuPatch } from "@api/ContextMenu";
import { definePluginSettings, Settings } from "@api/Settings";
import { getUserSettingLazy } from "@api/UserSettings";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { AuthenticationStore, React, showToast } from "@webpack/common";

import { makeBlue, makeNormal } from "./avatar";

const Native = VencordNative.pluginHelpers.BlueStatus as PluginNative<typeof import("./native")>;
const logger = new Logger("BlueStatus");
const StatusSetting = getUserSettingLazy<string>("status", "status");

const DEFAULT_SERVER = "https://arham-pi.taila1cfdc.ts.net/typing-verbs";
const BLUE = "#3b6cf6";
const CACHE_TTL = 2 * 60_000;   // ask again about someone after 2 minutes
const SCAN_EVERY = 4000;        // ask the server about new avatars on screen every 4 seconds

const settings = definePluginSettings({
    blue: {
        type: OptionType.BOOLEAN,
        description: "Be blue (same as picking Blue in your status menu). Sets you to Online",
        default: false,
        onChange: (on: boolean) => apply(on, quietNext),   // runs whenever it changes (menu, settings, or the plugin itself)
    },
    blueAvatar: {
        type: OptionType.BOOLEAN,
        description: "While you're blue, make your real profile picture blue (everyone on Discord sees it). Your original is saved on this computer and comes back when you stop being blue",
        default: true,
    },
    tint: {
        type: OptionType.SLIDER,
        description: "How blue your profile picture gets",
        markers: [10, 25, 40, 60, 80, 100],
        default: 40,
        stickToMarkers: false,
    },
    color: {
        type: OptionType.STRING,
        description: "The blue (any CSS colour): for the dots you see, and your profile picture's tint",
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
    markDots();
    busy = busy.then(() => pushBlue(on, quiet)).then(() => blueAvatar(on));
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

// your real profile picture: blue while you're blue, your original back after
async function blueAvatar(on: boolean) {
    if (IS_WEB) return;
    // turning blue off always puts your original back, even if the setting was switched off in the meantime
    const err = on
        ? (settings.store.blueAvatar ? await makeBlue(settings.store.color || BLUE, (settings.store.tint ?? 40) / 100) : undefined)
        : await makeNormal();
    if (err) showToast({ text: `BlueStatus: ${err}${on ? "" : ". It'll try again next time you stop being blue"}`, variant: "critical" });
}

// picking another status in Discord turns blue off (checked every few seconds, and when the status menu is used)
function checkStatus() {
    if (settings.store.blue && StatusSetting && StatusSetting.getSetting() !== "online") setBlue(false, true);
}

// ---------- everyone else: who's blue ----------
const cache = new Map<string, { blue: boolean; at: number; }>();
let timer: ReturnType<typeof setInterval> | undefined;
let asking = false;

const avatarId = (img: HTMLImageElement) => img.src.match(/\/(?:avatars|users)\/(\d{15,20})\//)?.[1];

async function scan() {
    checkStatus();
    markDots();   // safety net: re-tag every few seconds even if nothing seemed to change
    if (asking || document.hidden) return;
    const me = AuthenticationStore.getId();
    const now = Date.now();
    const ids = new Set<string>();
    for (const img of document.querySelectorAll<HTMLImageElement>('img[src*="/avatars/"]')) {
        const id = avatarId(img);
        if (id && id !== me && !(cache.get(id) && now - cache.get(id)!.at < CACHE_TTL)) ids.add(id);
    }
    if (!ids.size) return;
    const ask = [...ids];
    asking = true;
    try {
        for (let i = 0; i < ask.length; i += 50) {
            const batch = ask.slice(i, i + 50);
            const blue = new Set(await Native.getBlue(settings.store.serverUrl, batch));
            for (const id of batch) cache.set(id, { blue: blue.has(id), at: Date.now() });
        }
        markDots();
    } catch (e) {
        // server down: try again later, keep what we knew
        for (const id of ask) if (!cache.has(id)) cache.set(id, { blue: false, at: Date.now() - CACHE_TTL + 30_000 });
    } finally {
        asking = false;
    }
}

// ---------- painting the dots ----------
// Discord draws the "online" dot in different ways depending on where (an SVG shape next to the avatar, or a
// separate little box with a mask), but it always has a mask with "status-online" in it. So: for each blue
// person's avatar on screen, go up to the nearest box that has an online dot and only this one avatar in it,
// and tag that dot. The stylesheet colours tagged dots.
let style: HTMLStyleElement | undefined;
let observer: MutationObserver | undefined;
const TAG = "data-vc-blue";
// the online dot, and the "..." typing bubble that replaces it while they type (its white dots are drawn separately)
const DOT = '[mask*="status-online"],[mask*="status-typing"]';

function blueIds() {
    const ids = new Set([...cache].filter(([, v]) => v.blue).map(([id]) => id));
    const me = AuthenticationStore.getId();
    if (me) settings.store.blue ? ids.add(me) : ids.delete(me);
    return ids;
}

function markDots() {
    if (!style) return;
    const blue = blueIds();
    const tagged = new Set<Element>();
    if (blue.size) {
        for (const img of document.querySelectorAll<HTMLImageElement>('img[src*="/avatars/"]')) {
            const id = avatarId(img);
            if (!id || !blue.has(id)) continue;
            let el: Element | null = img;
            for (let up = 0; up < 6 && el; up++) {
                el = el.parentElement;
                if (!el) break;
                // a box with someone else's avatar in it too is too far up (a list, a voice channel...)
                if ([...el.querySelectorAll<HTMLImageElement>('img[src*="/avatars/"]')].some(i => avatarId(i) !== id)) break;
                const dots = el.querySelectorAll(DOT);
                if (dots.length) { dots.forEach(d => tagged.add(d)); break; }
            }
        }
    }
    for (const el of document.querySelectorAll(`[${TAG}]`)) if (!tagged.has(el)) el.removeAttribute(TAG);
    for (const el of tagged) if (!el.hasAttribute(TAG)) el.setAttribute(TAG, "");
}

function updateStyle() {
    if (!style) return;
    const c = settings.store.color || BLUE;
    // an SVG dot is coloured with fill; the box kind has a coloured <div> inside
    style.textContent = `[${TAG}]{fill:${c}!important;color:${c}!important}[${TAG}]>div[style*="background"]{background-color:${c}!important}`;
    markDots();
}

// re-tag when Discord redraws things (at most ~4 times a second)
let queued = false;
function onMutation() {
    if (queued) return;
    queued = true;
    setTimeout(() => { queued = false; markDots(); }, 250);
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
    description: "A 5th status: blue. Pick \"Blue\" in your status menu (you're Online for real): your profile picture turns a bit blue for everyone, and everyone with BlueStatus sees you with a blue dot. Uses the TypingVerbs server",
    authors: [{ name: "Arham", id: 0n }],
    settings,

    start() {
        style = document.createElement("style");
        style.id = "vc-blue-status";
        document.head.appendChild(style);
        updateStyle();
        addGlobalContextMenuPatch(menuPatch);
        timer = setInterval(scan, SCAN_EVERY);
        observer = new MutationObserver(onMutation);
        // new things on screen, and dots that change in place (typing bubble -> dot again, a new avatar picture)
        observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["mask", "src"] });
        // blue: tell the server again, in case it changed while Discord was closed.
        // not blue: just put your original avatar back if a blue one got left behind (Discord closed while blue)
        if (settings.store.blue) setBlue(true, true);
        else busy = busy.then(() => blueAvatar(false));
    },

    stop() {
        clearInterval(timer);
        observer?.disconnect();
        removeGlobalContextMenuPatch(menuPatch);
        style?.remove();
        style = undefined;
        document.querySelectorAll(`[${TAG}]`).forEach(el => el.removeAttribute(TAG));
        cache.clear();
    },
});
