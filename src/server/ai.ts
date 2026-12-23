import "server-only";
import type { Complete } from "@/core/chat";

/** Add a provider by writing one function that turns a prompt into text. Nothing else in the app knows who answers. */
interface Provider { label: string; complete: Complete }
const env = () => ({ key: process.env.AI_API_KEY ?? "", model: process.env.AI_MODEL ?? "", base: process.env.AI_BASE_URL?.replace(/\/$/, ""), timeout: Number(process.env.AI_TIMEOUT_MS) || 25_000 });

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<Record<string, unknown>> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(env().timeout) });
  if (!res.ok) throw new Error(`AI provider answered ${res.status}`);
  return (await res.json()) as Record<string, unknown>;
}
const PROVIDERS: Record<string, () => Provider> = {
  anthropic: () => { const e = env(); return { label: "Anthropic", complete: async (system, messages) => {
    const r = (await post(`${e.base ?? "https://api.anthropic.com"}/v1/messages`, { "x-api-key": e.key, "anthropic-version": "2023-06-01" }, { model: e.model, max_tokens: 1400, system, messages })) as { content?: { type: string; text?: string }[] };
    const text = r.content?.filter((c) => c.type === "text").map((c) => c.text).join(""); if (!text) throw new Error("Empty reply"); return text; } }; },
  openai: () => { const e = env(); return { label: "OpenAI-compatible", complete: async (system, messages) => {
    const r = (await post(`${e.base ?? "https://api.openai.com/v1"}/chat/completions`, { authorization: `Bearer ${e.key}` }, { model: e.model, response_format: { type: "json_object" }, messages: [{ role: "system", content: system }, ...messages] })) as { choices?: { message?: { content?: string } }[] };
    const text = r.choices?.[0]?.message?.content; if (!text) throw new Error("Empty reply"); return text; } }; },
};
/** Returns null, and the app says "Demo mode", unless a provider, key and model are all set. */
export function provider(): Provider | null {
  const make = PROVIDERS[(process.env.AI_PROVIDER ?? "").toLowerCase()], e = env();
  if (!make || !e.key || !e.model) return null;
  const p = make();
  return { ...p, complete: async (s, m) => { try { return await p.complete(s, m); } catch (x) { console.error("[ai]", p.label, x instanceof Error ? x.message : x); throw x; } } };
}
export const aiStatus = () => { const p = provider(); return { live: !!p, label: p ? p.label : "Demo mode" }; };
