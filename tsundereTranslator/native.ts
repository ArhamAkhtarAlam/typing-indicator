/*
 * Runs outside Discord's page (Discord blocks the page from talking to localhost and most sites),
 * so the plugin can ask Ollama or an online AI.
 */

import type { IpcMainInvokeEvent } from "electron";

type Msg = { role: string; content: string; };
type Answer = { text?: string; error?: string; };

const base = (url: string) => {
    const u = new URL(url);
    if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("the Ollama address has to start with http:// or https://");
    return u.origin;
};

async function post(url: string, headers: Record<string, string>, body: unknown, timeoutMs: number) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
        const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body), signal: ctrl.signal });
        const text = await res.text();
        let json: any = null;
        try { json = JSON.parse(text); } catch { }
        return { status: res.status, ok: res.ok, json, text };
    } catch (e: any) {
        return { status: 0, ok: false, json: null, text: ctrl.signal.aborted ? "took too long" : String(e?.message ?? e) };
    } finally {
        clearTimeout(timer);
    }
}

// ---------- Ollama (your computer, or another one like a Raspberry Pi) ----------
export async function chat(_: IpcMainInvokeEvent, url: string, model: string, messages: Msg[], timeoutMs: number): Promise<Answer> {
    let u: string;
    try { u = base(url); } catch (e: any) { return { error: e.message }; }
    const r = await post(`${u}/api/chat`, {}, { model, messages, stream: false, keep_alive: "30m", options: { temperature: 0.7, num_predict: 120 } }, timeoutMs);
    if (r.status === 0) return { error: r.text };
    if (!r.ok) return { error: `Ollama answered ${r.status}: ${(r.json?.error ?? r.text).slice(0, 200)}` };
    return { text: String(r.json?.message?.content ?? "") };
}

// load the model into memory now, so the first message isn't slow
export async function warmUp(_: IpcMainInvokeEvent, url: string, model: string): Promise<{ ok?: boolean; error?: string; }> {
    let u: string;
    try { u = base(url); } catch (e: any) { return { error: e.message }; }
    const r = await post(`${u}/api/generate`, {}, { model, keep_alive: "30m" }, 120_000);
    if (r.status === 0) return { error: r.text };
    return r.ok ? { ok: true } : { error: `Ollama answered ${r.status}: ${(r.json?.error ?? r.text).slice(0, 200)}` };
}

// ---------- online AIs with a free API key ----------
// fixed addresses: your key only ever goes to the service you picked
const ONLINE: Record<string, string> = {
    groq: "https://api.groq.com/openai/v1/chat/completions",
    gemini: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    openrouter: "https://openrouter.ai/api/v1/chat/completions",
};

export async function online(_: IpcMainInvokeEvent, service: string, key: string, model: string, messages: Msg[], timeoutMs: number): Promise<Answer> {
    const url = ONLINE[service];
    if (!url) return { error: `unknown service ${service}` };
    return openAiStyle(url, key, model, messages, timeoutMs);
}

// the "OpenAI style" request all three use (not exported: every export can be called from the page)
async function openAiStyle(url: string, key: string, model: string, messages: Msg[], timeoutMs: number): Promise<Answer> {
    if (!key.trim()) return { error: "no API key set (put it in apiKey in the settings)" };
    const r = await post(url, { Authorization: `Bearer ${key.trim()}` }, { model, messages, temperature: 0.7, max_tokens: 300 }, timeoutMs);
    if (r.status === 0) return { error: r.text };
    // Gemini says a wrong key with a 400 instead
    if (r.status === 401 || r.status === 403 || (r.status === 400 && /api.?key/i.test(r.text))) return { error: "the API key didn't work, check apiKey" };
    if (r.status === 429) return { error: "out of free uses for now, try again later" };
    if (r.status === 404) return { error: `model '${model}' not found, change onlineModel` };
    if (!r.ok) {
        const e = (Array.isArray(r.json) ? r.json[0] : r.json)?.error;
        return { error: `${r.status}: ${String(typeof e === "string" ? e : e?.message ?? r.text).slice(0, 200)}` };
    }
    return { text: String(r.json?.choices?.[0]?.message?.content ?? "") };
}
