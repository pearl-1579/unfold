import { z } from "zod";
import type { Patch, Proposal } from "./ai-contract";
import { buildProfile, clamp, emptyInputs, type ProfileInputs } from "./profile";
import type { Roadmap } from "./roadmap";
import type { Answer, Dim, Evidence, Profile, Recommendation } from "./types";

export type ChatKind = "consult" | "discover";
export type ChatMode = "live" | "demo" | "fallback";
export interface ChatMeta { mode?: ChatMode; notice?: string; suggestions?: string[]; proposals?: Proposal[]; heard?: Evidence[]; done?: boolean }
export interface ChatMessage { id: string; role: "user" | "assistant"; content: string; meta: ChatMeta; at: string }
export interface ChatContext { lastCareer?: string; asked?: string[] }
export interface Conversation { id: string; kind: ChatKind; title: string; updatedAt: string; messages: ChatMessage[] }
export interface HistoryItem { id: string; completedAt: string; answered: number; clarity: number; country?: string; top: { slug: string; score: number; badges: string[] }[] }
export interface AppState {
  user: { id: string; name: string | null; email: string | null; guest: boolean } | null;
  settings: { consultantAccess: boolean | null; reduceMotion: boolean };
  assessment: { id: string; status: "active" | "done"; answers: Answer[] } | null;
  inputs: ProfileInputs;
  history: HistoryItem[]; saved: string[];
  roadmaps: (Roadmap & { id: string; createdAt: string })[];
  conversations: Conversation[];
  ai: { live: boolean; label: string };
}
export const emptyState = (ai = { live: false, label: "Demo mode" }): AppState => ({ user: null, settings: { consultantAccess: null, reduceMotion: false }, assessment: null, inputs: emptyInputs(), history: [], saved: [], roadmaps: [], conversations: [], ai });
export const profileOf = (s: AppState): Profile => buildProfile(s.inputs);
export const hasProfile = (s: AppState) => s.inputs.answers.some((a) => !a.skipped) || s.inputs.extra.length > 0;

/** The only way a confirmed change enters a profile, whether it came from a person, the demo rules or a model. */
export function applyPatch(inputs: ProfileInputs, patch: Patch, ref: string, quote: string): ProfileInputs {
  const facts = { ...inputs.facts, ...patch.facts };
  if (patch.addSkills?.length) facts.skills = [...new Set([...(facts.skills ?? buildProfile(inputs).facts.skills ?? []), ...patch.addSkills])];
  const extra = patch.avoid ? [...inputs.extra, { dim: `avo.${patch.avoid}` as Dim, value: 1, weight: 3, source: "correction" as const, ref, quote }] : inputs.extra;
  return { ...inputs, facts, extra, priorities: { ...inputs.priorities, ...patch.priorities } };
}
export function correct(inputs: ProfileInputs, dim: Dim, value: number): ProfileInputs {
  return { ...inputs, extra: [...inputs.extra.filter((e) => !(e.dim === dim && e.source === "correction")), { dim, value: clamp(value), weight: 5, source: "correction", ref: "profile", quote: "You set this yourself" }] };
}
export const clearCorrection = (inputs: ProfileInputs, dim: Dim): ProfileInputs => ({ ...inputs, extra: inputs.extra.filter((e) => !(e.dim === dim && e.source === "correction")) });
export const topOf = (recs: Recommendation[]) => recs.map((r) => ({ slug: r.match.slug, score: r.match.score, badges: r.badges }));

/* request shapes, shared by the routes and the client */
const cred = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email address").max(200), password: z.string().min(10, "Use at least 10 characters").max(200) });
export const signupSchema = cred.extend({ name: z.string().trim().max(80).optional() });
export const loginSchema = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email address").max(200), password: z.string().min(1, "Enter your password").max(200) });
export const settingsSchema = z.object({ consultantAccess: z.boolean().optional(), reduceMotion: z.boolean().optional(), name: z.string().trim().max(80).optional() });
