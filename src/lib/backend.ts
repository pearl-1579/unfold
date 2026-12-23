import type { AppState, ChatKind } from "@/core/app-state";
import type { Patch } from "@/core/ai-contract";
import type { Answer, Career } from "@/core/types";

export class ApiError extends Error { constructor(message: string, public status = 0, public field?: string) { super(message); } }
export interface ProfileChange { patch?: Patch; correction?: { dim: string; value: number | null }; replaceSkills?: string[]; forget?: { dim: string; quote: string } }
export interface Backend {
  careers(): Promise<Career[]>; state(): Promise<AppState>;
  guest(): Promise<AppState>; signup(b: { email: string; password: string; name?: string }): Promise<AppState>; login(b: { email: string; password: string }): Promise<AppState>; logout(): Promise<AppState>;
  startAssessment(): Promise<AppState>; saveAnswers(a: Answer[]): Promise<AppState>; completeAssessment(): Promise<AppState>;
  changeProfile(c: ProfileChange): Promise<AppState>; setSaved(slug: string, on: boolean): Promise<AppState>;
  createRoadmap(slug: string, months: number): Promise<AppState>; setMilestone(id: string, key: string, done: boolean): Promise<AppState>; deleteRoadmap(id: string): Promise<AppState>;
  chat(kind: ChatKind, message: string, conversationId?: string): Promise<{ state: AppState; conversationId: string }>; decide(messageId: string, proposalId: string, accept: boolean): Promise<AppState>; deleteConversation(id: string): Promise<AppState>;
  settings(s: { consultantAccess?: boolean; reduceMotion?: boolean; name?: string }): Promise<AppState>; exportData(): Promise<string>; remove(scope: "assessments" | "conversations" | "account", password?: string): Promise<AppState>;
}
async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try { res = await fetch(`/api/${path}`, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(70_000) }); }
  catch { throw new ApiError("We could not reach the server. Check your connection and try again."); }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.error ?? "Something went wrong. Try again.", res.status, data?.field);
  return data as T;
}
/** Talks to our own API. The preview build swaps this file for one that keeps everything in the browser. */
export const backend: Backend = {
  careers: () => call("GET", "careers"), state: () => call("GET", "state"),
  guest: () => call("POST", "auth/guest"), signup: (b) => call("POST", "auth/signup", b), login: (b) => call("POST", "auth/login", b), logout: () => call("POST", "auth/logout"),
  startAssessment: () => call("POST", "assessment"), saveAnswers: (answers) => call("PUT", "assessment", { answers: answers.map(({ heard: _h, ...a }) => a) }), completeAssessment: () => call("POST", "assessment/complete"),
  changeProfile: (c) => call("PATCH", "profile", c), setSaved: (slug, on) => call(on ? "PUT" : "DELETE", `saved/${slug}`),
  createRoadmap: (slug, months) => call("POST", "roadmaps", { slug, months }), setMilestone: (id, key, done) => call("PATCH", `roadmaps/${id}`, { key, done }), deleteRoadmap: (id) => call("DELETE", `roadmaps/${id}`),
  chat: (kind, message, conversationId) => call("POST", "chat", { kind, message, conversationId }), decide: (messageId, proposalId, accept) => call("PATCH", "chat", { messageId, proposalId, accept }), deleteConversation: (id) => call("DELETE", `chat/${id}`),
  settings: (s) => call("PATCH", "settings", s), exportData: async () => JSON.stringify(await call("GET", "account"), null, 2), remove: (scope, password) => call("DELETE", "account", { scope, password }),
};
export const PREVIEW = false;
