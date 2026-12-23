import "server-only";
import type { Prisma, User } from "@/generated/prisma/client";
import { applyPatch, clearCorrection, correct, emptyState, topOf, type AppState, type ChatContext, type ChatKind, type ChatMeta } from "@/core/app-state";
import type { Patch } from "@/core/ai-contract";
import { pruneAnswers } from "@/core/assess";
import { respond } from "@/core/chat";
import { recommend } from "@/core/match";
import { buildProfile, clarity, type ProfileInputs } from "@/core/profile";
import { buildRoadmap, type Roadmap } from "@/core/roadmap";
import type { Answer, Career, Dim, Evidence, Facts, Weights } from "@/core/types";
import { localise } from "@/data/countries";
import { aiStatus, provider } from "./ai";
import { db } from "./db";
import { HttpError } from "./http";

const J = (x: unknown) => x as Prisma.InputJsonValue;
let careerCache: { at: number; list: Career[] } | undefined;
export async function careers(): Promise<Career[]> {
  if (careerCache && Date.now() - careerCache.at < 300_000) return careerCache.list;
  const rows = await db.career.findMany({ select: { content: true }, orderBy: { slug: "asc" } });
  if (!rows.length) throw new HttpError(503, "The career library is empty. Run the seed command from the README.");
  careerCache = { at: Date.now(), list: rows.map((r) => r.content as unknown as Career) }; return careerCache.list;
}

const toAnswer = (r: { questionId: string; optionIds: string[]; facts: unknown; text: string | null; heard: unknown; skipped: boolean }): Answer => ({ questionId: r.questionId, optionIds: r.optionIds.length ? r.optionIds : undefined, facts: (r.facts as Facts) ?? undefined, text: r.text ?? undefined, heard: (r.heard as Evidence[]) ?? undefined, skipped: r.skipped || undefined });

export async function inputsFor(userId: string): Promise<{ inputs: ProfileInputs; assessment: AppState["assessment"] }> {
  const [profile, priorities, latest] = await Promise.all([
    db.userProfile.findUnique({ where: { userId } }), db.careerPriority.findMany({ where: { userId } }),
    db.assessment.findFirst({ where: { userId }, orderBy: { startedAt: "desc" }, include: { responses: { orderBy: { position: "asc" } } } }),
  ]);
  const answers = latest?.responses.map(toAnswer) ?? [];
  return { inputs: { answers, extra: (profile?.evidence as unknown as Evidence[]) ?? [], facts: (profile?.facts as Facts) ?? {}, priorities: Object.fromEntries(priorities.map((p) => [p.priority, p.value])) as Partial<Weights> }, assessment: latest && { id: latest.id, status: latest.status === "DONE" ? "done" : "active", answers } };
}
async function saveInputs(userId: string, i: ProfileInputs) {
  await db.$transaction([
    db.userProfile.upsert({ where: { userId }, create: { userId, facts: J(i.facts), evidence: J(i.extra) }, update: { facts: J(i.facts), evidence: J(i.extra) } }),
    db.careerPriority.deleteMany({ where: { userId } }),
    db.careerPriority.createMany({ data: Object.entries(i.priorities).map(([priority, value]) => ({ userId, priority, value: Math.round(value!) })) }),
  ]);
}
const roadmapOut = (r: Prisma.CareerRoadmapGetPayload<{ include: { milestones: true } }>) => ({ ...(r.content as unknown as Roadmap), id: r.id, createdAt: r.createdAt.toISOString(), milestones: r.milestones.sort((a, b) => a.position - b.position).map((m) => ({ key: m.key, month: m.month, phase: m.phase, type: m.type as never, title: m.title, detail: m.detail, hours: m.hours, resources: m.resources as never, done: m.done })) });

export async function stateFor(user: User | null): Promise<AppState> {
  if (!user) return emptyState(aiStatus());
  const userId = user.id;
  const [{ inputs, assessment }, history, saved, roadmaps, conversations] = await Promise.all([
    inputsFor(userId), db.assessmentHistory.findMany({ where: { userId }, orderBy: { completedAt: "desc" }, take: 20, include: { assessment: { include: { recommendations: { orderBy: { position: "asc" } } } } } }),
    db.savedCareer.findMany({ where: { userId }, orderBy: { createdAt: "desc" } }), db.careerRoadmap.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, include: { milestones: true } }),
    db.conversation.findMany({ where: { userId }, orderBy: { updatedAt: "desc" }, take: 12, include: { messages: { orderBy: { createdAt: "asc" }, take: 80 } } }),
  ]);
  return {
    user: { id: userId, name: user.name, email: user.email, guest: !user.email }, settings: { consultantAccess: user.consultantAccess, reduceMotion: user.reduceMotion }, inputs, assessment,
    history: history.map((h) => ({ id: h.id, completedAt: h.completedAt.toISOString(), answered: h.answered, clarity: h.clarity, country: h.country ?? undefined, top: h.assessment.recommendations.map((r) => ({ slug: r.careerSlug, score: r.score, badges: r.badges })) })),
    saved: saved.map((s) => s.careerSlug), roadmaps: roadmaps.map(roadmapOut), ai: aiStatus(),
    conversations: conversations.map((c) => ({ id: c.id, kind: c.kind as ChatKind, title: c.title, updatedAt: c.updatedAt.toISOString(), messages: c.messages.map((m) => ({ id: m.id, role: m.role as "user", content: m.content, meta: m.meta as ChatMeta, at: m.createdAt.toISOString() })) })),
  };
}

export async function startAssessment(userId: string) {
  // An untouched one is reused, so opening the page twice does not leave empties behind.
  const open = await db.assessment.findFirst({ where: { userId, status: "ACTIVE" }, include: { _count: { select: { responses: true } } } });
  if (open && !open._count.responses) return; await db.assessment.create({ data: { userId } });
}
export async function saveAnswers(userId: string, answers: Answer[]) {
  const list = pruneAnswers(answers); const a = (await db.assessment.findFirst({ where: { userId }, orderBy: { startedAt: "desc" } })) ?? (await db.assessment.create({ data: { userId } }));
  const known = new Set((await db.assessmentQuestion.findMany({ select: { id: true } })).map((q) => q.id));
  await db.$transaction([
    db.assessmentResponse.deleteMany({ where: { assessmentId: a.id } }),
    db.assessmentResponse.createMany({ data: list.filter((x) => known.has(x.questionId)).map((x, position) => ({ assessmentId: a.id, questionId: x.questionId, position, optionIds: x.optionIds ?? [], facts: x.facts ? J(x.facts) : undefined, text: x.text, heard: x.heard ? J(x.heard) : undefined, skipped: !!x.skipped })) }),
    db.assessment.update({ where: { id: a.id }, data: { updatedAt: new Date() } }),
  ]);
}
export async function completeAssessment(userId: string) {
  const { inputs, assessment } = await inputsFor(userId); if (!assessment || assessment.answers.filter((a) => !a.skipped).length < 4) throw new HttpError(409, "Answer a few more questions first, so there is something to match on.");
  const p = buildProfile(inputs), list = localise(await careers(), p.facts.country), recs = recommend(p, list);
  await db.$transaction([
    db.assessment.update({ where: { id: assessment.id }, data: { status: "DONE", completedAt: new Date() } }), db.careerRecommendation.deleteMany({ where: { assessmentId: assessment.id } }),
    db.careerRecommendation.createMany({ data: recs.map((r, position) => ({ userId, assessmentId: assessment.id, careerSlug: r.match.slug, position, score: r.match.score, low: r.match.low, high: r.match.high, badges: r.badges, parts: J(r.match.parts) })) }),
    db.assessmentHistory.upsert({ where: { assessmentId: assessment.id }, create: { userId, assessmentId: assessment.id, answered: assessment.answers.length, clarity: clarity(p), country: p.facts.country }, update: { answered: assessment.answers.length, clarity: clarity(p), country: p.facts.country, completedAt: new Date() } }),
  ]);
  return topOf(recs);
}
export async function changeProfile(userId: string, change: { patch?: Patch; correction?: { dim: string; value: number | null }; replaceSkills?: string[]; forget?: number }) {
  let { inputs } = await inputsFor(userId);
  if (change.patch) inputs = applyPatch(inputs, change.patch, "profile", "You changed this in your profile");
  if (change.correction) inputs = change.correction.value === null ? clearCorrection(inputs, change.correction.dim as Dim) : correct(inputs, change.correction.dim as Dim, change.correction.value);
  if (change.replaceSkills) inputs = { ...inputs, facts: { ...inputs.facts, skills: change.replaceSkills } };
  await saveInputs(userId, inputs);
}
export async function createRoadmap(userId: string, slug: string, months: number) {
  const { inputs } = await inputsFor(userId); const p = buildProfile(inputs); const c = localise(await careers(), p.facts.country).find((x) => x.slug === slug); if (!c) throw new HttpError(404, "We do not have that career.");
  const { milestones, ...content } = buildRoadmap(p, c, months);
  await db.$transaction([db.careerRoadmap.deleteMany({ where: { userId, careerSlug: slug } }), db.careerRoadmap.create({ data: { userId, careerSlug: slug, months, content: J(content), milestones: { create: milestones.map(({ done: _done, resources, ...m }, position) => ({ ...m, position, resources: J(resources) })) } } })]);
}
export async function chat(user: User, kind: ChatKind, message: string, conversationId?: string) {
  const { inputs } = await inputsFor(user.id); const profile = buildProfile(inputs); const all = await careers();
  const existing = conversationId ? await db.conversation.findFirst({ where: { id: conversationId, userId: user.id }, include: { messages: { orderBy: { createdAt: "asc" } } } }) : null; if (conversationId && !existing) throw new HttpError(404, "That conversation no longer exists.");
  const r = await respond({ kind, message, history: existing?.messages.map((m) => ({ role: m.role as "user", content: m.content })) ?? [], profile, all, context: (existing?.context as ChatContext) ?? {}, complete: provider()?.complete ?? null, allowed: user.consultantAccess === true });
  const c = existing ?? (await db.conversation.create({ data: { userId: user.id, kind, title: message ? message.slice(0, 70) : kind === "discover" ? "Getting to know you" : "New conversation" } }));
  if (message) await db.conversationMessage.create({ data: { conversationId: c.id, role: "user", content: message } });
  const meta: ChatMeta = { mode: r.mode, notice: r.notice, suggestions: r.suggestions, proposals: r.proposals, heard: r.heard, done: r.done };
  await db.conversationMessage.create({ data: { conversationId: c.id, role: "assistant", content: r.reply, meta: J(meta) } });
  await db.conversation.update({ where: { id: c.id }, data: { context: J(r.context) } });
  // In the discovery conversation, telling us about yourself is the point, so it is kept and shown. The consultant always asks first.
  if (kind === "discover" && (r.heard.length || Object.keys(r.facts ?? {}).length || r.priorities)) await saveInputs(user.id, { ...inputs, extra: [...inputs.extra, ...r.heard], facts: { ...inputs.facts, ...r.facts }, priorities: { ...inputs.priorities, ...r.priorities } });
  return c.id;
}
export async function decideProposal(userId: string, messageId: string, proposalId: string, accept: boolean) {
  const m = await db.conversationMessage.findFirst({ where: { id: messageId, conversation: { userId } } }); const meta = (m?.meta ?? {}) as ChatMeta, p = meta.proposals?.find((x) => x.id === proposalId); if (!m || !p) throw new HttpError(404, "That suggestion no longer exists."); if (p.status !== "open") return;
  if (accept) { const { inputs } = await inputsFor(userId); await saveInputs(userId, applyPatch(inputs, p.patch, `chat-${proposalId}`, p.label)); }
  await db.conversationMessage.update({ where: { id: messageId }, data: { meta: J({ ...meta, proposals: meta.proposals!.map((x) => (x.id === proposalId ? { ...x, status: accept ? "applied" : "dismissed" } : x)) }) } });
}
export async function forgetHeard(userId: string, dim: string, quote: string) { const { inputs } = await inputsFor(userId); await saveInputs(userId, { ...inputs, extra: inputs.extra.filter((e) => !(e.dim === dim && e.quote === quote)) }); }
