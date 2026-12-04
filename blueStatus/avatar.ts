/*
 * BlueStatus: your real profile picture turns blue while you're blue (for everyone on Discord),
 * and goes back when you stop being blue.
 * The original is saved on this computer (Vencord's DataStore) until it's put back.
 */

import * as DataStore from "@api/DataStore";
import { Logger } from "@utils/Logger";
import { PluginNative } from "@utils/types";
import { RestAPI, UserStore } from "@webpack/common";

const Native = VencordNative.pluginHelpers.BlueStatus as PluginNative<typeof import("./native")>;
const KEY = "BlueStatus_avatar";
const logger = new Logger("BlueStatus");

interface Saved {
    userId: string;
    original: string | null;   // your picture as a data: URL, or null = you had Discord's default one
    tintedHash: string;        // the blue one we uploaded (to know if you changed it yourself in the meantime)
}

// any CSS colour -> [r, g, b] from 0 to 1
function rgb(color: string): [number, number, number] {
    const ctx = document.createElement("canvas").getContext("2d")!;
    ctx.fillStyle = "#3b6cf6";
    ctx.fillStyle = color;   // ignored if it isn't a valid colour
    const m = String(ctx.fillStyle).match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
    return m ? [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255] : [0.23, 0.42, 0.96];
}

// like a blue photo filter: dark parts become deep blue, light parts light blue (so details stay), mixed with the original
export function tintPixels(px: Uint8ClampedArray, color: [number, number, number], amount: number) {
    const [r, g, b] = color;
    for (let i = 0; i < px.length; i += 4) {
        const l = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
        const blue = (c: number) => 255 * (l < 0.5 ? 2 * l * c : c + (1 - c) * (2 * l - 1));
        px[i] = px[i] * (1 - amount) + blue(r) * amount;
        px[i + 1] = px[i + 1] * (1 - amount) + blue(g) * amount;
        px[i + 2] = px[i + 2] * (1 - amount) + blue(b) * amount;
    }
}

async function tintImage(dataUrl: string, color: string, amount: number) {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    const size = Math.min(512, img.naturalWidth || 512);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, size, size);   // an animated one stops on its first frame here
    const data = ctx.getImageData(0, 0, size, size);
    tintPixels(data.data, rgb(color), amount);
    ctx.putImageData(data, 0, 0);
    return canvas.toDataURL("image/png");
}

async function upload(avatar: string | null) {
    const res = await RestAPI.patch({ url: "/users/@me", body: { avatar } });
    return (res?.body?.avatar ?? null) as string | null;
}

// which step went wrong -> something readable (the full error is in the console: Ctrl+Shift+I)
export function why(e: any, step: string) {
    logger.error(`Avatar: ${step} failed:`, e);
    if (step === "upload") {
        if (e?.status === 429) return "Discord says you're changing your avatar too fast, try again in a few minutes";
        const body = e?.body;
        if (body?.captcha_key) return "Discord wanted a captcha and it wasn't finished, try again";
        const msg = body?.errors?.avatar?._errors?.[0]?.message ?? body?.message
            ?? (body?.errors && JSON.stringify(body.errors).slice(0, 200));
        return msg ? `Discord said: ${msg}` : `Discord didn't accept the new avatar (error ${e?.status ?? "?"})`;
    }
    // the Node side of the plugin only updates when Discord fully restarts
    if (step === "download" && typeof Native?.fetchImage !== "function")
        return "fully quit Discord (Cmd+Q / right-click it in the tray, Quit) and open it again, the plugin was only half updated";
    return `couldn't ${step === "download" ? "download your current avatar" : "make the blue picture"}: ${e?.message ?? e}`;
}

// runs one step, and if it fails, says which one
async function step<T>(name: string, run: () => Promise<T>) {
    try { return await run(); } catch (e) { throw { step: name, e }; }
}

/** Make your avatar blue. Returns an error message, or nothing if it worked (or was already blue). */
export async function makeBlue(color: string, amount: number): Promise<string | void> {
    const me = UserStore.getCurrentUser();
    if (!me || amount <= 0) return;
    const saved = await DataStore.get<Saved>(KEY);
    if (saved?.userId === me.id && me.avatar === saved.tintedHash) return;   // already blue

    try {
        const hash = me.avatar;
        const base = hash ? `https://cdn.discordapp.com/avatars/${me.id}/${hash}` : null;
        const { original, source } = await step("download", async () => ({
            // keep the real original (animated stays animated when it comes back)
            original: base ? await Native.fetchImage(`${base}.${hash!.startsWith("a_") ? "gif" : "png"}?size=1024`) : null,
            // what to tint: your picture, or Discord's default one if you don't have your own
            source: base
                ? await Native.fetchImage(`${base}.png?size=512`)
                : await Native.fetchImage(`https://cdn.discordapp.com/embed/avatars/${Number((BigInt(me.id) >> 22n) % 6n)}.png`),
        }));
        const blue = await step("tint", () => tintImage(source, color, amount));
        // save the original BEFORE changing anything, so it can always be put back
        await DataStore.set(KEY, { userId: me.id, original, tintedHash: "" } satisfies Saved);
        const newHash = await step("upload", () => upload(blue));
        if (newHash) await DataStore.set(KEY, { userId: me.id, original, tintedHash: newHash } satisfies Saved);
    } catch (err: any) {
        const saved2 = await DataStore.get<Saved>(KEY);
        if (saved2 && !saved2.tintedHash) await DataStore.del(KEY);   // nothing was changed
        return why(err?.e ?? err, err?.step ?? "tint");
    }
}

/** Put your original avatar back. Returns an error message, or nothing if it worked (or there was nothing to do). */
export async function makeNormal(): Promise<string | void> {
    const me = UserStore.getCurrentUser();
    const saved = await DataStore.get<Saved>(KEY);
    if (!me || !saved || saved.userId !== me.id) return;
    // you changed your avatar yourself while blue: keep yours, forget the old one
    if (!saved.tintedHash || me.avatar !== saved.tintedHash) {
        await DataStore.del(KEY);
        return;
    }
    try {
        await upload(saved.original);
        await DataStore.del(KEY);
    } catch (e) {
        return why(e, "upload");   // keep the saved original, so it can be tried again
    }
}
