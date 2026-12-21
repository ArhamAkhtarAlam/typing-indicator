/*
 * Updates the ready-made install (install-prebuilt.ps1) from inside Discord. Runs in the main process, see native.ts.
 * Only ever downloads from this repo's own releases, and only touches a folder that install made (it has a version.txt).
 */

import { createHash } from "crypto";
import { mkdir, readFile, rename, rm, rmdir, writeFile } from "fs/promises";
import { join } from "path";

const RELEASES = "https://github.com/ArhamAkhtarAlam/typing-indicator/releases/download/prebuilt";
const FILES = ["patcher.js", "preload.js", "renderer.js", "renderer.css", "version.txt"];

/** "<vencord> <plugins> [quests] [timezones]" */
const readable = (text: string) => /^[0-9a-f]{7,40} [0-9a-f]{40}(?: quests)?(?: timezones)?$/.test(text.trim()) ? text.trim() : undefined;
async function get(url: string) {
    const res = await fetch(url, { signal: AbortSignal.timeout(120_000), cache: "no-store" });
    if (!res.ok) throw new Error(`GitHub said ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
}
const releaseOf = (version: string) => RELEASES + (version.includes(" quests") ? "-quests" : "") + (version.includes(" timezones") ? "-timezones" : "");

export interface Update { /** can this install update itself? */ able: boolean; /** something is different */ found: boolean; /** ...and it's our plugins, not only Vencord */ plugins: boolean; }

export async function look(folder: string): Promise<Update> {
    const mine = readable(await readFile(join(folder, "version.txt"), "utf8").catch(() => ""));
    if (!mine) return { able: false, found: false, plugins: false };
    const theirs = readable((await get(`${releaseOf(mine)}/version.txt`)).toString());
    if (!theirs) throw new Error("couldn't read the newest version");
    return { able: true, found: theirs !== mine, plugins: theirs.split(" ")[1] !== mine.split(" ")[1] };
}

let busy = false;
/** downloads everything first, checks it, and only then swaps the files. The new ones are used after a restart */
export async function install(folder: string) {
    if (busy) throw new Error("it's already updating");
    busy = true;
    const fresh = join(folder, "update-new"), old = join(folder, "update-old");
    try {
        const mine = readable(await readFile(join(folder, "version.txt"), "utf8").catch(() => ""));
        if (!mine) throw new Error("this isn't the ready-made install");
        const from = releaseOf(mine), sums = new Map((await get(`${from}/sums.txt`)).toString().trim().split("\n").map(l => l.trim().split(/\s+\*?/).reverse() as [string, string]));
        await rm(fresh, { recursive: true, force: true });
        await rm(old, { recursive: true, force: true });
        await mkdir(fresh); await mkdir(old);
        await Promise.all(FILES.map(async name => {
            const data = await get(`${from}/${name}`);
            // (also when GitHub is halfway through putting up a new version)
            if (createHash("sha256").update(data).digest("hex") !== sums.get(name)) throw new Error(`${name} didn't arrive in one piece. Try again in a few minutes`);
            await writeFile(join(fresh, name), data);
        }));
        const done: string[] = [];
        try {
            for (const name of FILES) {
                await rename(join(folder, name), join(old, name));
                done.push(name);
                await rename(join(fresh, name), join(folder, name));
            }
        } catch (e) {
            for (const name of done) await rename(join(old, name), join(folder, name)).catch(() => { });   // all of the old ones back
            throw e;
        }
        await rm(old, { recursive: true, force: true }).catch(() => { });
    } finally {
        await rm(fresh, { recursive: true, force: true }).catch(() => { });
        await rmdir(old).catch(() => { });   // (only if it's empty: anything still in it is the only copy)
        busy = false;
    }
}
