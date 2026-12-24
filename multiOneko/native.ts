/*
 * MultiplayerOneko, a Vencord user plugin
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Runs in Discord's main (Node) process, so requests to the server aren't blocked
// by Discord's Content-Security-Policy or by CORS. Same server as TypingVerbs.

import { BrowserWindow, type IpcMainInvokeEvent } from "electron";

import { install, look, type Update } from "./updater";

export interface SentEmote { name: string; with: string[]; seed: string; text?: string; }
export interface Sync { userId: string; token?: string; x: number; y: number; coat: string; rooms?: string[]; pets?: string[]; emote?: SentEmote; leave?: boolean; }
export interface Reply { status: number; cats: { id: string; x: number; y: number; coat: string; asleep: boolean; hears?: boolean; }[]; pets: string[]; emotes?: (SentEmote & { id: string; })[]; needRooms: boolean; asleep: boolean; token?: string; error?: string; }

export async function sync(event: IpcMainInvokeEvent, serverUrl: string, body: Sync): Promise<Reply> {
    // minimized or hidden = your cat naps. Asked here because the page itself doesn't always know
    const win = BrowserWindow.fromWebContents(event.sender);
    const asleep = !!win && (win.isMinimized() || !win.isVisible());
    const base = new URL(serverUrl);
    if (base.protocol !== "http:" && base.protocol !== "https:")
        throw new Error("Server URL must start with http:// or https://");
    const res = await fetch(new URL("v1/cats", base.href.endsWith("/") ? base.href : base.href + "/"), {
        // hears: we can receive emotes. Said here and not in index.ts, because this half is only new after a full restart
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, asleep, hears: true }),
        signal: AbortSignal.timeout(5000)
    });
    const reply = await res.json().catch(() => ({}));
    return { status: res.status, cats: Array.isArray(reply?.cats) ? reply.cats : [], pets: Array.isArray(reply?.pets) ? reply.pets : [], emotes: Array.isArray(reply?.emotes) ? reply.emotes : undefined, asleep, needRooms: !!reply?.needRooms, token: reply?.token, error: reply?.error };
}

/** is there a newer version of the ready-made install? Never throws: { error } instead */
export async function checkUpdate(_: IpcMainInvokeEvent): Promise<Update & { error?: string; }> {
    return look(__dirname).catch(e => ({ able: true, found: false, plugins: false, error: String(e?.message ?? e) }));
}
/** nothing back = it worked, and it's there after a restart */
export async function installUpdate(_: IpcMainInvokeEvent): Promise<string | undefined> {
    return install(__dirname).then(() => undefined, e => String(e?.message ?? e));
}

/** Discord's own window as it looks right now, to fly over as a paper airplane. It goes to the page it's a picture of, and nowhere else */
export async function photo(event: IpcMainInvokeEvent): Promise<Uint8Array | undefined> {
    const picture = await event.sender.capturePage(), { width } = picture.getSize();
    return width ? (width > 2560 ? picture.resize({ width: 2560, quality: "good" }) : picture).toJPEG(90) : undefined;
}
