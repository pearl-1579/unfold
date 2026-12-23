import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { respond } from "@/core/chat";
import { emptyProfile } from "@/core/types";
import { CAREERS } from "@/data/careers";
import { aiStatus, provider } from "@/server/ai";
import { PERSONAS, run } from "./personas";

/* A stand-in for the provider's API. It proves how we behave, not how any real model answers. */
let server: Server, reply: (n: number) => { status?: number; text?: string; hang?: boolean }, calls: { path: string; headers: Record<string, unknown>; body: { system?: string; messages: { content: string }[] } }[] = [];
beforeAll(async () => { server = createServer((req, res) => { let b = ""; req.on("data", (d) => (b += d)); req.on("end", () => { calls.push({ path: req.url!, headers: req.headers, body: JSON.parse(b) }); const r = reply(calls.length); if (r.hang) return; res.writeHead(r.status ?? 200, { "content-type": "application/json" }); res.end(JSON.stringify(req.url!.includes("chat/completions") ? { choices: [{ message: { content: r.text } }] } : { content: [{ type: "text", text: r.text }] })); }); }); await new Promise<void>((r) => server.listen(0, r)); });
afterAll(() => { server.closeAllConnections(); server.close(); });
beforeEach(() => { calls = []; Object.assign(process.env, { AI_PROVIDER: "anthropic", AI_API_KEY: "test-key", AI_MODEL: "test-model", AI_BASE_URL: `http://127.0.0.1:${(server.address() as { port: number }).port}`, AI_TIMEOUT_MS: "400" }); });
const p = run(PERSONAS.analystIN).profile;
const ask = (message: string, kind: "consult" | "discover" = "consult", allowed = true) => respond({ kind, message, history: [], profile: kind === "discover" ? emptyProfile() : p, all: CAREERS, context: {}, complete: provider()?.complete ?? null, allowed });

describe("AI provider", () => {
  it("is off, and says so, without a key", () => { process.env.AI_API_KEY = ""; expect(provider()).toBeNull(); expect(aiStatus()).toEqual({ live: false, label: "Demo mode" }); });
  it("uses a valid reply and checks the proposal", async () => { reply = () => ({ text: 'Here you go: {"reply":"Think about it.","suggestions":["Why?"],"proposals":[{"label":"Free only","patch":{"facts":{"budget":0,"hacked":true}}}]}' }); const r = await ask("I have no money"); expect(r).toMatchObject({ mode: "live", reply: "Think about it." }); expect(r.proposals[0].patch).toEqual({ facts: { budget: 0 } }); expect(calls[0].headers["x-api-key"]).toBe("test-key"); });
  it("speaks the OpenAI format too", async () => { process.env.AI_PROVIDER = "openai"; reply = () => ({ text: '{"reply":"Hello."}' }); expect((await ask("Hi")).reply).toBe("Hello."); expect(calls[0].path).toContain("chat/completions"); });
  it("asks once more after a malformed reply", async () => { reply = (n) => ({ text: n === 1 ? "sorry, no JSON" : '{"reply":"Second try."}' }); expect((await ask("Hi")).reply).toBe("Second try."); expect(calls).toHaveLength(2); });
  it("falls back, and says so, when replies stay malformed", async () => { reply = () => ({ text: '{"nope":1}' }); const r = await ask("What if I dislike coding?"); expect(r.mode).toBe("fallback"); expect(r.notice).toMatch(/could not read/); expect(r.reply).toMatch(/coding/); });
  it("falls back on errors and on timeouts", async () => { reply = () => ({ status: 529, text: "" }); expect((await ask("Why?")).mode).toBe("fallback"); reply = () => ({ hang: true }); const r = await ask("Why?"); expect(r.mode).toBe("fallback"); expect(r.notice).toMatch(/not responding/); });
  it("drops signals whose quote the person never said", async () => { reply = () => ({ text: '{"reply":"Nice. What next?","signals":[{"dim":"dir.make","value":0.9,"weight":1,"quote":"fixing bikes"},{"dim":"dir.lead","value":0.9,"weight":1,"quote":"I run a company"}]}' }); const r = await ask("I love fixing bikes", "discover"); expect(r.heard.map((h) => h.dim)).toEqual(["dir.make"]); });
  it("sends no profile without permission", async () => { reply = () => ({ text: '{"reply":"General answer."}' }); await ask("Why?", "consult", false); expect(calls[0].body.system).not.toContain('"country":"IN"'); });
});
