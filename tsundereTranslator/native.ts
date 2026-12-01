/*
 * Runs outside Discord's page (Discord blocks the page from talking to localhost), so the plugin can ask Ollama.
 */

import type { IpcMainInvokeEvent } from "electron";

const base = (url: string) => {
    const u = new URL(url);
    if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("the Ollama address has to start with http:// or https://");
    return u.origin;
};

export async function chat(_: IpcMainInvokeEvent, url: string, model: string, messages: { role: string; content: string; }[], timeoutMs: number) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
        const res = await fetch(`${base(url)}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ model, messages, stream: false, keep_alive: "30m", options: { temperature: 0.7, num_predict: 120 } }),
            signal: ctrl.signal,
        });
        if (!res.ok) return { error: `Ollama answered ${res.status}: ${(await res.text()).slice(0, 200)}` };
        const json = await res.json();
        return { text: String(json?.message?.content ?? "") };
    } catch (e: any) {
        return { error: ctrl.signal.aborted ? "took too long" : String(e?.message ?? e) };
    } finally {
        clearTimeout(timer);
    }
}

// load the model into memory now, so the first message isn't slow
export async function warmUp(_: IpcMainInvokeEvent, url: string, model: string) {
    try {
        const res = await fetch(`${base(url)}/api/generate`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ model, keep_alive: "30m" }),
        });
        return res.ok ? { ok: true } : { error: `Ollama answered ${res.status}: ${(await res.text()).slice(0, 200)}` };
    } catch (e: any) {
        return { error: String(e?.message ?? e) };
    }
}
