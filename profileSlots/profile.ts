/*
 * ProfileSlots: saving your whole look, and putting a saved look back on.
 * Only ever reads and changes YOUR OWN profile.
 */

import * as DataStore from "@api/DataStore";
import { Logger } from "@utils/Logger";
import { PluginNative } from "@utils/types";
import { RestAPI, UserStore } from "@webpack/common";

const Native = VencordNative.pluginHelpers.ProfileSlots as PluginNative<typeof import("./native")>;
const logger = new Logger("ProfileSlots");
const KEY = "ProfileSlots_slots";

export interface Slot {
    name: string;
    savedAt: number;
    userId: string;
    avatarHash: string | null;     // null = Discord's default avatar
    avatar: string | null;         // the picture itself (data: URL), in case it's not in "recent avatars" anymore
    bannerHash: string | null;
    banner: string | null;
    globalName: string | null;
    nameStyle: { fontId: number; effectId: number; colors: number[]; } | null;
    decorationSkuId: string | null;
    nameplateSkuId: string | null;
    tag: { guildId: string | null; enabled: boolean; } | null;
    bio: string;
    pronouns: string;
    accentColor: number | null;
    themeColors: [number, number] | null;
}

export const getSlots = async () => ((await DataStore.get<Record<string, Slot>>(KEY)) ?? {});
const me = () => UserStore.getCurrentUser();
const cdn = (path: string, hash: string) => `https://cdn.discordapp.com/${path}/${hash}.${hash.startsWith("a_") ? "gif" : "png"}?size=1024`;

/** Save how your profile looks right now as a slot. */
export async function saveSlot(name: string): Promise<Slot> {
    const user = me() as any;
    if (!user) throw new Error("not logged in?");
    const res = await RestAPI.get({ url: `/users/${user.id}/profile`, query: { with_mutual_guilds: false } });
    const p = res?.body?.user_profile ?? {};
    const pg = user.primaryGuild;
    const avatarHash: string | null = user.avatar ?? null;
    const bannerHash: string | null = p.banner ?? user.banner ?? null;
    const style = user.displayNameStyles;

    const slot: Slot = {
        name,
        savedAt: Date.now(),
        userId: user.id,
        avatarHash,
        avatar: avatarHash ? await Native.fetchImage(cdn(`avatars/${user.id}`, avatarHash)) : null,
        bannerHash,
        banner: bannerHash ? await Native.fetchImage(cdn(`banners/${user.id}`, bannerHash)).catch(() => null) : null,
        globalName: user.globalName ?? null,
        nameStyle: style ? { fontId: style.fontId, effectId: style.effectId, colors: [...(style.colors ?? [])] } : null,
        decorationSkuId: user.avatarDecorationData?.skuId ?? null,
        nameplateSkuId: user.collectibles?.nameplate?.skuId ?? null,
        tag: pg ? { guildId: pg.identityGuildId ?? pg.identity_guild_id ?? null, enabled: !!(pg.identityEnabled ?? pg.identity_enabled) } : null,
        bio: p.bio ?? "",
        pronouns: p.pronouns ?? "",
        accentColor: p.accent_color ?? null,
        themeColors: p.theme_colors ?? null,
    };
    const all = await getSlots();
    all[name.toLowerCase()] = slot;
    await DataStore.set(KEY, all);
    return slot;
}

export async function deleteSlot(name: string) {
    const all = await getSlots();
    const had = !!all[name.toLowerCase()];
    delete all[name.toLowerCase()];
    await DataStore.set(KEY, all);
    return had;
}

// ---------- putting a slot back on ----------
const LABELS: Record<string, string> = {
    avatar: "avatar", avatar_id: "avatar", global_name: "display name", avatar_decoration_sku_id: "decoration",
    nameplate_sku_id: "nameplate", display_name_font_id: "name style", display_name_effect_id: "name style",
    display_name_colors: "name style", bio: "bio", pronouns: "pronouns", accent_color: "profile colour",
    theme_colors: "profile theme", banner: "banner", tag: "server tag",
};
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

// one request with every change in it (Discord is strict about how often you edit your profile);
// if Discord rejects some fields (e.g. a decoration you don't own anymore, or something that needs Nitro),
// send the rest again without them
async function send(method: "patch" | "put", url: string, body: Record<string, any>, failed: Set<string>) {
    for (let attempt = 0; attempt < 3 && Object.keys(body).length; attempt++) {
        try {
            await RestAPI[method]({ url, body });
            return;
        } catch (e: any) {
            if (e?.status === 429) { await sleep(((e?.body?.retry_after ?? 3) * 1000) + 500); continue; }
            const bad = Object.keys(e?.body?.errors ?? {}).filter(k => k in body);
            logger.warn(`${url} refused:`, e?.body ?? e);
            if (!bad.length) { Object.keys(body).forEach(k => failed.add(LABELS[k] ?? k)); return; }
            for (const k of bad) { failed.add(LABELS[k] ?? k); delete body[k]; }
        }
    }
}

async function recentAvatarId(hash: string) {
    try {
        const res = await RestAPI.get({ url: "/users/@me/avatars" });
        const list: any[] = Array.isArray(res?.body) ? res.body : (res?.body?.avatars ?? res?.body?.recent_avatars ?? []);
        return list.find(i => i && Object.values(i).some(v => v === hash))?.id ?? null;
    } catch {
        return null;
    }
}

/** Put a saved slot on. Returns what couldn't be changed (empty = everything worked). */
export async function applySlot(slot: Slot): Promise<string[]> {
    const user = me() as any;
    if (!user || user.id !== slot.userId) return ["that slot was saved on another account"];
    const failed = new Set<string>();
    const res = await RestAPI.get({ url: `/users/${user.id}/profile`, query: { with_mutual_guilds: false } }).catch(() => null);
    const p = res?.body?.user_profile ?? {};
    const same = (a: any, b: any) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

    // your account: avatar, display name, decoration, nameplate, name style
    const account: Record<string, any> = {};
    if ((user.avatar ?? null) !== slot.avatarHash) {
        if (!slot.avatarHash) account.avatar = null;
        else {
            // from "recent avatars" if it's there (same picture, no new entry in that list), otherwise upload it again
            const id = await recentAvatarId(slot.avatarHash);
            if (id != null) account.avatar_id = id;
            else if (slot.avatar) account.avatar = slot.avatar;
        }
    }
    if ((user.globalName ?? null) !== slot.globalName) account.global_name = slot.globalName;
    if ((user.avatarDecorationData?.skuId ?? null) !== slot.decorationSkuId) account.avatar_decoration_sku_id = slot.decorationSkuId;
    if ((user.collectibles?.nameplate?.skuId ?? null) !== slot.nameplateSkuId) account.nameplate_sku_id = slot.nameplateSkuId;
    const style = user.displayNameStyles ? { fontId: user.displayNameStyles.fontId, effectId: user.displayNameStyles.effectId, colors: [...(user.displayNameStyles.colors ?? [])] } : null;
    if (!same(style, slot.nameStyle)) {
        account.display_name_font_id = slot.nameStyle?.fontId ?? null;
        account.display_name_effect_id = slot.nameStyle?.effectId ?? null;
        account.display_name_colors = slot.nameStyle?.colors ?? null;
    }
    await send("patch", "/users/@me", account, failed);

    // your profile: bio, pronouns, colours, banner
    const profile: Record<string, any> = {};
    if ((p.bio ?? "") !== slot.bio) profile.bio = slot.bio;
    if ((p.pronouns ?? "") !== slot.pronouns) profile.pronouns = slot.pronouns;
    if (!same(p.accent_color, slot.accentColor)) profile.accent_color = slot.accentColor;
    if (!same(p.theme_colors, slot.themeColors)) profile.theme_colors = slot.themeColors;
    if ((p.banner ?? user.banner ?? null) !== slot.bannerHash) {
        if (!slot.bannerHash) profile.banner = null;
        else if (slot.banner) profile.banner = slot.banner;
    }
    await send("patch", `/users/@me/profile`, profile, failed);

    // server tag
    const pg = user.primaryGuild;
    const tagNow = pg ? { guildId: pg.identityGuildId ?? pg.identity_guild_id ?? null, enabled: !!(pg.identityEnabled ?? pg.identity_enabled) } : null;
    if (!same(tagNow, slot.tag)) {
        const body = { identity_guild_id: slot.tag?.guildId ?? null, identity_enabled: !!slot.tag?.enabled };
        const before = failed.size;
        await send("put", "/users/@me/clan", body, failed);
        if (failed.size > before) { failed.delete("identity_guild_id"); failed.delete("identity_enabled"); failed.add("server tag"); }
    }
    return [...failed];
}
