/*
 * BongoCord, a Vencord user plugin
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Runs in Discord's main (Node) process: reads Bongo Cat's tap count, talks to the game mod through files in
// ~/.bongocord, and to the server (Discord's page isn't allowed to).

import { execFile } from "child_process";
import { createHash } from "crypto";
import { type IpcMainInvokeEvent, shell } from "electron";
import { copyFile, mkdir, readdir, readFile, rename, stat, unlink, writeFile } from "fs/promises";
import { homedir } from "os";
import { join } from "path";

import { MOD } from "./mod";

const GAME = "3419430";
const DIR = join(homedir(), ".bongocord");
const DLL = "BongoCordMod.dll";
const MOD_VERSION = 5;   // the same as v in mod/BongoCordMod.cs

// ---------- finding Steam ----------
let steamDir: Promise<string | undefined> | undefined;
const exists = (p: string) => stat(p).then(() => true, () => false);

async function findSteam() {
    const home = homedir();
    const places: string[] = [];
    if (process.platform === "win32") {
        const fromRegistry = await new Promise<string | undefined>(done =>
            execFile("reg", ["query", "HKCU\\Software\\Valve\\Steam", "/v", "SteamPath"], { windowsHide: true }, (_, out) =>
                done(String(out ?? "").match(/SteamPath\s+REG_SZ\s+(.+)/)?.[1]?.trim())));
        if (fromRegistry) places.push(fromRegistry);
        places.push("C:\\Program Files (x86)\\Steam");
    } else if (process.platform === "darwin") places.push(join(home, "Library/Application Support/Steam"));
    else places.push(join(home, ".steam/steam"), join(home, ".local/share/Steam"), join(home, ".var/app/com.valvesoftware.Steam/.local/share/Steam"));
    for (const p of places) if (await exists(join(p, "steamapps"))) return p;
}
async function steam() {
    const found = await (steamDir ??= findSteam());
    if (!found) steamDir = undefined;   // maybe it gets installed later
    return found;
}

// ---------- the tap count Steam saves (every few minutes) ----------
type Tree = { [key: string]: Tree | number | string; };
function parse(b: Buffer, at = 0): [Tree, number] {
    const out: Tree = {};
    const text = () => { const end = b.indexOf(0, at); if (end < 0) throw new Error("cut off"); const s = b.toString("utf8", at, end); at = end + 1; return s; };
    while (at < b.length) {
        const type = b[at++];
        if (type === 8) break;
        const key = text();
        if (type === 0) { const [v, next] = parse(b, at); out[key] = v; at = next; }
        else if (type === 1) out[key] = text();
        else if (type === 2) { out[key] = b.readInt32LE(at); at += 4; }
        else if (type === 3) { out[key] = b.readFloatLE(at); at += 4; }
        else if (type === 7) { out[key] = Number(b.readBigUInt64LE(at)); at += 8; }
        else throw new Error("unknown type " + type);
    }
    return [out, at];
}

async function savedTaps(): Promise<number | undefined> {
    const root = await steam();
    if (!root) return;
    const dir = join(root, "appcache/stats");
    const files = await Promise.all((await readdir(dir).catch(() => [] as string[]))
        .filter(f => new RegExp(`^UserGameStats_\\d+_${GAME}\\.bin$`).test(f))
        .map(async f => ({ f: join(dir, f), at: (await stat(join(dir, f))).mtimeMs })));
    const newest = files.sort((a, b) => b.at - a.at)[0];   // more than one Steam account: whoever played last
    if (!newest) return;
    const [tree] = parse(await readFile(newest.f));
    const stats = (tree.cache ?? tree) as any;
    const taps = stats["4"]?.data;   // stat 4 is "BongoTap"
    return Number.isInteger(taps) && taps >= 0 ? taps : undefined;
}

// ---------- the game mod ----------
interface GameState { v: number; at: number; taps: number; me: string; lobby?: string; members: { id: string; name: string; chests?: string[]; }[]; chat?: { n: number; text: string; }[]; }
async function game(): Promise<GameState | undefined> {
    try {
        const s = JSON.parse(await readFile(join(DIR, "state.json"), "utf8"));
        if (Math.abs(Date.now() - s.at) < 5000 && Number.isInteger(s.taps)) return s;
    } catch { }   // not installed, not running, or just being written
}
// friends in the same lobby can match these; nobody else can turn them into a Steam account
const tagOf = (lobby: string, id: string) => createHash("sha256").update(`bongo:${lobby}:${id}`).digest("hex").slice(0, 24);

let slowTaps: { at: number; taps?: number; } | undefined;
export async function status(_: IpcMainInvokeEvent): Promise<{ taps?: number; live: boolean; lobby?: string; tag?: string; version?: number; chat?: { n: number; text: string; }[]; }> {
    const s = await game();
    if (s) return { taps: s.taps, live: true, lobby: s.lobby && tagOf(s.lobby, "lobby"), tag: s.lobby && tagOf(s.lobby, s.me), version: s.v, chat: s.chat ?? [] };
    if (!slowTaps || Date.now() - slowTaps.at > 30_000) slowTaps = { at: Date.now(), taps: await savedTaps().catch(() => undefined) };
    return { taps: slowTaps.taps, live: false };
}

let count = 0;
export async function act(_: IpcMainInvokeEvent, what: "pat" | "gift", tag: string, chest?: "item" | "emote"): Promise<string> {
    if ((what !== "pat" && what !== "gift") || (chest && chest !== "item" && chest !== "emote")) return "error";
    const s = await game();
    if (!s) return "no-game";
    if (tag === "me") return s.v >= 4 ? command({ act: what, to: "me", chest }) : "old-mod";
    if (!s.lobby) return "no-lobby";
    const member = s.members.find(m => tagOf(s.lobby!, m.id) === tag);
    if (!member) return "not-here";
    if (chest && !(s.v >= 2)) return "old-mod";   // it would ignore the choice, and maybe pay for the wrong chest
    return command({ act: what, to: member.id, chest });
}

/** makes your cat say something in the lobby */
export async function say(_: IpcMainInvokeEvent, text: string): Promise<string> {
    const s = await game();
    if (!s) return "no-game";
    if (!s.lobby) return "no-lobby";
    return s.v >= 4 ? command({ act: "say", text: String(text) }) : "old-mod";
}

async function command(what: { act: string; to?: string; chest?: string; text?: string; }): Promise<string> {
    const n = `${Date.now()}-${++count}`, result = join(DIR, "result.json");
    await unlink(result).catch(() => { });
    await writeFile(join(DIR, "cmd.json"), JSON.stringify({ n, at: Date.now(), ...what }));
    for (let i = 0; i < 30; i++) {
        await new Promise(r => setTimeout(r, 100));
        try {
            const r = JSON.parse(await readFile(result, "utf8"));
            if (r.n === n) return String(r.result);
        } catch { }
    }
    await unlink(join(DIR, "cmd.json")).catch(() => { });   // too late now
    return "no-answer";
}

// ---------- putting the mod in the game ----------
async function gameData() {
    const root = await steam();
    if (!root) throw new Error("couldn't find Steam");
    const libraries = [root];
    const list = await readFile(join(root, "steamapps/libraryfolders.vdf"), "utf8").catch(() => "");
    for (const m of list.matchAll(/"path"\s+"([^"]+)"/g)) libraries.push(m[1].replace(/\\\\/g, "\\"));
    for (const lib of libraries) {
        const dir = join(lib, "steamapps/common/BongoCat");
        for (const entry of await readdir(dir).catch(() => [] as string[])) {
            const data = entry.endsWith(".app") ? join(dir, entry, "Contents/Resources/Data") : entry.endsWith("_Data") ? join(dir, entry) : "";
            if (!data || !await exists(data)) continue;
            if (!await exists(join(data, "Managed/Assembly-CSharp.dll"))) throw new Error("this version of Bongo Cat is built in a way the mod can't use");
            return data;
        }
    }
    throw new Error("couldn't find Bongo Cat. Is it installed on Steam?");
}

async function setMod(on: boolean) {
    // Discord still running an older plugin than the one that installed the mod: don't go back to the old mod
    const seen = await readFile(join(DIR, "state.json"), "utf8").then(s => JSON.parse(s).v, () => 0);
    if (on && seen > MOD_VERSION) throw new Error("Bongo Cat already has a newer mod than this. Fully quit Discord, open it again, then try once more");
    const data = await gameData();
    const names = join(data, "ScriptingAssemblies.json"), boots = join(data, "RuntimeInitializeOnLoads.json"), dll = join(data, "Managed", DLL);
    const a = JSON.parse(await readFile(names, "utf8")), b = JSON.parse(await readFile(boots, "utf8"));
    if (!Array.isArray(a.names) || !Array.isArray(a.types) || !Array.isArray(b.root)) throw new Error("Bongo Cat's files look different than expected, so nothing was changed");
    const i = a.names.indexOf(DLL);
    if (i >= 0) { a.names.splice(i, 1); a.types.splice(i, 1); }
    b.root = b.root.filter((r: any) => r.assemblyName !== "BongoCordMod");
    if (on) {
        // keep the originals next to them (only ever from a game without the mod)
        if (i < 0) for (const f of [names, boots]) await copyFile(f, f + ".before-bongocord");
        a.names.push(DLL);
        a.types.push(16);
        b.root.push({ assemblyName: "BongoCordMod", nameSpace: "BongoCord", className: "Link", methodName: "Boot", loadTypes: 0, isUnityClass: false });
        await mkdir(DIR, { recursive: true });
        // first, so the game never looks for a file that isn't there. Swapped in whole: the game may be running the old one
        await writeFile(dll + ".new", Buffer.from(MOD, "base64"));
        await rename(dll + ".new", dll).catch(async e => { await unlink(dll + ".new").catch(() => { }); throw e; });
    }
    await writeFile(names, JSON.stringify(a));
    await writeFile(boots, JSON.stringify(b));
    if (!on) await unlink(dll).catch(() => { });
}

export async function modInstalled(_: IpcMainInvokeEvent): Promise<"yes" | "old" | "no"> {
    try {
        const data = await gameData();
        if (!JSON.parse(await readFile(join(data, "ScriptingAssemblies.json"), "utf8")).names.includes(DLL)) return "no";
        return (await readFile(join(data, "Managed", DLL))).equals(Buffer.from(MOD, "base64")) ? "yes" : "old";
    } catch { return "no"; }
}

/** @returns what went wrong, or "" */
export async function changeMod(_: IpcMainInvokeEvent, on: boolean): Promise<string> {
    try { await setMod(!!on); return ""; }
    catch (e: any) {
        if (e?.code === "EBUSY" || (process.platform === "win32" && e?.code === "EPERM")) return "Bongo Cat is still running. Quit it and try again";
        if (e?.code === "EPERM" || e?.code === "EACCES") return "Discord isn't allowed to change Bongo Cat's files. On a Mac: System Settings > Privacy & Security > App Management";
        return String(e?.message ?? e);
    }
}

// ---------- close the game, put the mod in, open it again ----------
const run = (cmd: string, args: string[]) => new Promise<string>(done => execFile(cmd, args, { windowsHide: true, timeout: 10_000 }, (_, out) => done(String(out ?? ""))));
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

async function gameOpen() {
    if (process.platform === "win32") return (await run("tasklist", ["/FI", "IMAGENAME eq BongoCat.exe", "/NH"])).toLowerCase().includes("bongocat.exe");
    return !!(await run("pgrep", process.platform === "darwin" ? ["-x", "BongoCat"] : ["-f", "BongoCat\\.exe"])).trim();
}

// always asks it to close, never forces it: the game saves your taps when it closes
async function closeGame() {
    if (!await gameOpen()) return true;
    const s = await game();
    if (s && s.v >= 5) await command({ act: "quit" });
    else if (process.platform === "win32") await run("taskkill", ["/IM", "BongoCat.exe"]);
    else if (process.platform === "darwin") await run("osascript", ["-l", "JavaScript", "-e",
        'ObjC.import("AppKit"); ObjC.unwrap($.NSRunningApplication.runningApplicationsWithBundleIdentifier("com.Irox-Games.BongoCat")).forEach(a => a.terminate)']);
    for (let i = 0; i < 30; i++) {
        await sleep(500);
        if (!await gameOpen()) return true;
    }
    return false;
}

let fixing = false;
/** @returns what went wrong, or "" once the game is back with the mod */
export async function fix(event: IpcMainInvokeEvent): Promise<string> {
    if (fixing) return "already on it, give it a moment";
    fixing = true;
    try {
        await gameData();   // can't find the game? Then don't close anything
        if (!await closeGame()) return "Bongo Cat didn't close. Quit it yourself, then try again";
        const error = await changeMod(event, true);
        await sleep(2500);   // Steam needs a moment to notice that it closed
        const opened = Date.now();
        await shell.openExternal(`steam://rungameid/${GAME}`);
        if (error) return error;
        for (let i = 0; i < 60; i++) {
            await sleep(1000);
            const s = await game();
            if (s && s.at > opened && s.v === MOD_VERSION) return "";
        }
        return "the mod is in, but Bongo Cat hasn't answered yet. If it's open, wait a bit and try !bongopet me";
    } catch (e: any) {
        return String(e?.message ?? e);
    } finally { fixing = false; }
}

// ---------- the server ----------
export interface Sync { userId: string; token?: string; bonks: number; taps?: number | null; tag?: string; rooms?: string[]; leave?: boolean; }
export interface Reply { status: number; cats: { id: string; bonks: number; taps: number | null; tag: string | null; }[]; needRooms: boolean; token?: string; error?: string; }

function address(serverUrl: string, path: string) {
    const base = new URL(serverUrl);
    if (base.protocol !== "http:" && base.protocol !== "https:")
        throw new Error("Server URL must start with http:// or https://");
    return new URL(path, base.href.endsWith("/") ? base.href : base.href + "/");
}

export async function sync(_: IpcMainInvokeEvent, serverUrl: string, body: Sync): Promise<Reply> {
    const res = await fetch(address(serverUrl, "v1/bongo"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(5000)
    });
    const reply = await res.json().catch(() => ({}));
    return { status: res.status, cats: Array.isArray(reply?.cats) ? reply.cats : [], needRooms: !!reply?.needRooms, token: reply?.token, error: reply?.error };
}

export async function lookup(_: IpcMainInvokeEvent, serverUrl: string, ids: string[]): Promise<Record<string, number>> {
    const url = address(serverUrl, "v1/taps");
    url.searchParams.set("ids", ids.join(","));
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`server replied ${res.status}`);
    return (await res.json())?.taps ?? {};
}
