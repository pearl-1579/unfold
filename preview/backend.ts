import { applyPatch, clearCorrection, correct, emptyState, topOf, type AppState, type ChatContext } from "@/core/app-state";
import { pruneAnswers } from "@/core/assess";
import { interpretStory, respond, type Complete } from "@/core/chat";
import { recommend } from "@/core/match";
import { buildProfile, clarity } from "@/core/profile";
import { buildRoadmap } from "@/core/roadmap";
import type { Dim } from "@/core/types";
import { CAREERS } from "@/data/careers";
import { localise } from "@/data/countries";
import type { Backend, ProfileChange } from "@/lib/backend";

/* The preview has no server. This keeps the same data in the browser and calls the same engine. */
export class ApiError extends Error { constructor(message: string, public status = 0, public field?: string) { super(message); } }
export type { Backend, ProfileChange };
export const PREVIEW = true;
type Sample = { (input: { role: string; content: string }[], o?: object): Promise<{ text: string }> };
interface Host { use(n: string): Promise<unknown> }
const KEY = "unfold-preview-v1"; let state: AppState = emptyState(), ctx: Record<string, ChatContext> = {}, sample: Sample | null = null, denied = false;
try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (s?.state) { state = { ...emptyState(), ...s.state }; ctx = s.ctx ?? {}; } } catch { /* storage may be unavailable; memory still works */ }
const host = (window as unknown as { claude?: Host }).claude;
const found = host ? Promise.race([host.use("sample").then((s) => { sample = s as Sample | null; }), new Promise<void>((r) => setTimeout(r, 2500))]).catch(() => {}) : Promise.resolve();
const uid = () => Math.random().toString(36).slice(2, 11); const ai = () => (sample && !denied ? { live: true, label: "Claude" } : { live: false, label: "Demo mode" });
const keep = (s: AppState): AppState => { state = { ...s, ai: ai() }; try { localStorage.setItem(KEY, JSON.stringify({ state, ctx })); } catch { /* ignore */ } return state; };
const user = (s: AppState): AppState => (s.user ? s : { ...s, user: { id: uid(), name: null, email: null, guest: true } });
const complete = (): Complete | null => (sample && !denied ? async (system, messages) => { try { const [first, ...rest] = messages; const list = first.role === "user" ? [{ role: "user", content: `${system}\n\n${first.content}` }, ...rest] : [{ role: "user", content: system }, ...messages]; return (await sample!(list, { cache: false })).text; } catch (e) { if ((e as { code?: string }).code === "not_granted") denied = true; throw e; } } : null);
const setInputs = (f: (i: AppState["inputs"]) => AppState["inputs"]) => { const s = user(state); return keep({ ...s, inputs: f(s.inputs) }); }; const no = async (): Promise<AppState> => { throw new ApiError("Accounts are switched off in this preview."); };
export const backend: Backend = {
  careers: async () => CAREERS, state: async () => { await found; return keep(state); }, guest: async () => keep(user(state)), signup: no, login: no, logout: async () => state,
  startAssessment: async () => keep({ ...user(state), assessment: { id: uid(), status: "active", answers: [] }, inputs: { ...state.inputs, answers: [] } }),
  saveAnswers: async (raw) => { const answers = pruneAnswers(raw); for (const a of answers) if (a.text?.trim() && !a.skipped) a.heard = (await interpretStory(a.text, null)).heard; const s = user(state); return keep({ ...s, assessment: { id: s.assessment?.id ?? uid(), status: s.assessment?.status ?? "active", answers }, inputs: { ...s.inputs, answers } }); },
  completeAssessment: async () => { const s = user(state); if (!s.assessment) throw new ApiError("Answer a few questions first."); const p = buildProfile(s.inputs), recs = recommend(p, localise(CAREERS, p.facts.country)), id = s.assessment.id; return keep({ ...s, assessment: { ...s.assessment, status: "done" }, history: [{ id, completedAt: new Date().toISOString(), answered: s.assessment.answers.length, clarity: clarity(p), country: p.facts.country, top: topOf(recs) }, ...s.history.filter((h) => h.id !== id)].slice(0, 20) }); },
  changeProfile: async (c) => setInputs((i) => { let n = i; if (c.forget) return { ...n, extra: n.extra.filter((e) => !(e.dim === c.forget!.dim && e.quote === c.forget!.quote)) }; if (c.patch) n = applyPatch(n, c.patch, "profile", "You changed this in your profile"); if (c.correction) n = c.correction.value === null ? clearCorrection(n, c.correction.dim as Dim) : correct(n, c.correction.dim as Dim, c.correction.value); if (c.replaceSkills) n = { ...n, facts: { ...n.facts, skills: c.replaceSkills } }; return n; }),
  setSaved: async (slug, on) => { const s = user(state); return keep({ ...s, saved: on ? [slug, ...s.saved.filter((x) => x !== slug)] : s.saved.filter((x) => x !== slug) }); },
  createRoadmap: async (slug, months) => { const s = user(state), p = buildProfile(s.inputs), c = localise(CAREERS, p.facts.country).find((x) => x.slug === slug)!; return keep({ ...s, roadmaps: [{ ...buildRoadmap(p, c, months), id: uid(), createdAt: new Date().toISOString() }, ...s.roadmaps.filter((r) => r.careerSlug !== slug)] }); },
  setMilestone: async (id, key, done) => keep({ ...state, roadmaps: state.roadmaps.map((r) => (r.id === id ? { ...r, milestones: r.milestones.map((m) => (m.key === key ? { ...m, done } : m)) } : r)) }), deleteRoadmap: async (id) => keep({ ...state, roadmaps: state.roadmaps.filter((r) => r.id !== id) }),
  chat: async (kind, message, conversationId) => {
    const s = user(state), old = s.conversations.find((c) => c.id === conversationId), id = old?.id ?? uid(), profile = buildProfile(s.inputs), at = new Date().toISOString();
    const r = await respond({ kind, message, history: old?.messages.map((m) => ({ role: m.role, content: m.content })) ?? [], profile, all: CAREERS, context: ctx[id] ?? {}, complete: message ? complete() : null, allowed: s.settings.consultantAccess === true }); ctx[id] = r.context;
    const conv = { id, kind, title: old?.title ?? (message ? message.slice(0, 70) : "Getting to know you"), updatedAt: at, messages: [...(old?.messages ?? []), ...(message ? [{ id: uid(), role: "user" as const, content: message, meta: {}, at }] : []), { id: uid(), role: "assistant" as const, content: r.reply, meta: { mode: r.mode, notice: r.notice, suggestions: r.suggestions, proposals: r.proposals, heard: r.heard, done: r.done }, at }] };
    const now = user(state); const inputs = kind === "discover" ? { ...now.inputs, extra: [...now.inputs.extra, ...r.heard], facts: { ...now.inputs.facts, ...r.facts }, priorities: { ...now.inputs.priorities, ...r.priorities } } : now.inputs;
    return { conversationId: id, state: keep({ ...now, inputs, conversations: [conv, ...now.conversations.filter((c) => c.id !== id)].slice(0, 12) }) };
  },
  decide: async (messageId, proposalId, accept) => { let inputs = state.inputs; const conversations = state.conversations.map((c) => ({ ...c, messages: c.messages.map((m) => (m.id !== messageId ? m : { ...m, meta: { ...m.meta, proposals: m.meta.proposals?.map((p) => { if (p.id !== proposalId || p.status !== "open") return p; if (accept) inputs = applyPatch(inputs, p.patch, `chat-${p.id}`, p.label); return { ...p, status: accept ? ("applied" as const) : ("dismissed" as const) }; }) } })) })); return keep({ ...state, inputs, conversations }); },
  deleteConversation: async (id) => keep({ ...state, conversations: state.conversations.filter((c) => c.id !== id) }),
  settings: async ({ name, ...s }) => { const u = user(state); return keep({ ...u, user: { ...u.user!, name: name ?? u.user!.name }, settings: { ...u.settings, ...s } }); }, exportData: async () => JSON.stringify(state, null, 2),
  remove: async (scope) => { if (scope === "account") { ctx = {}; return keep(emptyState()); } if (scope === "conversations") return keep({ ...state, conversations: [] }); return keep({ ...state, inputs: emptyState().inputs, assessment: null, history: [], roadmaps: [] }); },
};
