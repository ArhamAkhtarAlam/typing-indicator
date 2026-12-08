/*
 * ProfileSlots, a Vencord user plugin
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Runs in Discord's main (Node) process: downloads your own avatar/banner so a slot can put them back later.

import type { IpcMainInvokeEvent } from "electron";

export async function fetchImage(_: IpcMainInvokeEvent, url: string) {
    const u = new URL(url);
    if (u.protocol !== "https:" || u.hostname !== "cdn.discordapp.com") throw new Error("only Discord's image server");
    const res = await fetch(u, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`Discord's image server replied ${res.status}`);
    const type = res.headers.get("content-type") || "image/png";
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
}
