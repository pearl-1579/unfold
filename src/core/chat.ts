import { consultPrompt, consultSchema, discoveryPrompt, discoverySchema, grounded, parseJson, signalsSchema, storyPrompt, type Patch, type Reply } from "./ai-contract";
import type { ChatContext, ChatKind, ChatMode } from "./app-state";
import { consultDemo, discoverDemo, missingTopics } from "./consult";
import { findCareers, readPriorities, readText } from "./listen";
import { localise } from "../data/countries";
import { matchAll, recommend } from "./match";
import { emptyProfile, type Career, type Evidence, type Profile } from "./types";

/** Any model is just this function. Providers live on the server; the preview supplies its own. */
export type Complete = (system: string, messages: { role: "user" | "assistant"; content: string }[]) => Promise<string>;
export interface ChatResult extends Reply { mode: ChatMode; notice?: string; context: ChatContext; priorities?: Patch["priorities"] }

async function structured<T>(complete: Complete, system: string, messages: { role: "user" | "assistant"; content: string }[], parse: (x: unknown) => T): Promise<T> {
  let last: unknown;
  for (let i = 0; i < 2; i++) {
    const raw = await complete(system, i ? [...messages, { role: "assistant", content: "{" }, { role: "user", content: "That was not valid. Reply again with one JSON object in the exact shape described, and nothing else." }] : messages);
    try { return parse(parseJson(raw)); } catch (e) { last = e; }
  }
  throw new MalformedReply(String(last));
}
export class MalformedReply extends Error {}

export async function respond(o: { kind: ChatKind; message: string; history: { role: "user" | "assistant"; content: string }[]; profile: Profile; all: Career[]; context: ChatContext; complete: Complete | null; allowed: boolean }): Promise<ChatResult> {
  const p = o.allowed || o.kind === "discover" ? o.profile : emptyProfile(); const careers = localise(o.all, p.facts.country);
  const demo = (mode: ChatMode, notice?: string): ChatResult => {
    if (o.kind === "discover") { const asked = o.context.asked ?? []; const r = discoverDemo(o.message, p, asked, !o.history.length && !o.message); return { ...r, mode, notice, context: { asked: r.topic ? [...asked, r.topic] : asked } }; }
    const r = consultDemo(o.message, p, careers, o.all, o.context); return { ...r, mode, notice, context: { lastCareer: r.career } };
  };
  if (!o.complete) return demo("demo");
  const messages = [...o.history.slice(-14), { role: "user" as const, content: `<person>${o.message || "(They have just opened the conversation. Greet them in a few words and ask your first question.)"}</person>` }];
  try {
    if (o.kind === "discover") {
      const turns = o.history.filter((m) => m.role === "user").length + 1; const r = await structured(o.complete, discoveryPrompt(p, missingTopics(p), turns), messages, (x) => discoverySchema.parse(x));
      const facts = { ...r.facts }; if (facts.skills) facts.skills = [...new Set([...(p.facts.skills ?? []), ...facts.skills])];
      return { reply: r.reply, suggestions: r.suggestions, proposals: [], heard: grounded(r.signals, o.message, `talk-${turns}`, "conversation"), facts, done: r.done, mode: "live", context: o.context, priorities: readPriorities(o.message) };
    }
    const named = findCareers(o.message, careers); const slug = named[0]?.slug ?? o.context.lastCareer; const c = careers.find((x) => x.slug === slug); const all = matchAll(p, careers); const m = c && all.find((x) => x.slug === c.slug);
    const extra = c && m ? `The career being discussed now: ${c.title}, match ${m.score}. Daily work: ${c.days.join("; ")}. Downsides: ${c.downs.join("; ")}. Education: ${c.edu.text} ${c.licence ?? ""} Ways in: ${c.routes.join("; ")}. Flags for this person: ${m.flags.map((f) => f.text).join(" ") || "none"}` : "";
    const r = await structured(o.complete, consultPrompt(p, recommend(p, careers, all), careers, extra), messages, (x) => consultSchema.parse(x));
    return { reply: r.reply, suggestions: r.suggestions, heard: [], proposals: r.proposals.filter((x) => Object.values(x.patch).some((v) => v && (typeof v !== "object" || Object.keys(v).length))).map((x, i) => ({ id: `a${Date.now().toString(36)}${i}`, label: x.label, patch: x.patch, status: "open" as const })), mode: "live", context: { lastCareer: slug } };
  } catch (e) {
    return demo("fallback", e instanceof MalformedReply ? "The AI service sent an answer we could not read, so this reply uses our built-in rules." : "The AI service is not responding, so this reply uses our built-in rules.");
  }
}

export async function interpretStory(text: string, complete: Complete | null): Promise<{ heard: Evidence[]; mode: ChatMode }> {
  if (complete) try { const r = await structured(complete, storyPrompt(), [{ role: "user", content: `<person>${text}</person>` }], (x) => signalsSchema.parse(x)); return { heard: grounded(r.signals, text, "story", "text"), mode: "live" }; } catch { return { heard: readText(text, "story").evidence, mode: "fallback" }; }
  return { heard: readText(text, "story").evidence, mode: "demo" };
}
