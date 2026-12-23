import type { LocalCareer } from "../data/countries";
import { QUESTIONS, QUESTION_BY_ID } from "../data/questions";
import { SKILLS } from "../data/skills";
import { COUNTRY_PACKS, money } from "../data/countries";
import type { Answer, Country, Dim, Profile, Question } from "./types";
import { buildProfile, clarity, clamp, dimScore, type ProfileInputs } from "./profile";
import { matchAll } from "./match";

export const MIN_QUESTIONS = 12, MAX_QUESTIONS = 18;

/** Why a conditional question applies, in words the user sees. Returning undefined means it does not. */
const CONDITIONS: Record<string, (p: Profile, a: Answer[]) => string | undefined> = {
  "deep-tech": (p) => (v(p, "dir.build") > 0.6 || (v(p, "dir.analyse") > 0.66 && v(p, "avo.coding") < 0.6)) ? "You were drawn to technology or data, so we want to know which part." : undefined,
  "deep-create": (p) => (v(p, "dir.create") > 0.6 || v(p, "abl.visual") > 0.62) ? "You like making things. This narrows down what kind." : undefined,
  "deep-people": (p) => (v(p, "dir.support") > 0.6 || v(p, "abl.people") > 0.62) ? "Helping people came up. There are very different ways to do it." : undefined,
  "deep-business": (p) => (v(p, "dir.lead") > 0.6 || v(p, "dir.organise") > 0.62 || v(p, "abl.strategy") > 0.62) ? "You like moving things forward. This shows us how." : undefined,
  "deep-hands": (p) => (v(p, "dir.make") > 0.6 || v(p, "avo.desk") > 0.6) ? "You would rather not sit at a desk, so we are looking at hands-on work." : undefined,
  "deep-science": (p) => (v(p, "dir.investigate") > 0.62) ? "You chase questions. The kind of question matters." : undefined,
  "clarify-money": (p) => (p.priorities.money >= 68 && p.priorities.passion >= 68) ? "You rated both pay and enjoyment very highly, and they sometimes pull apart." : undefined,
  "clarify-risk": (p) => (p.priorities.stability >= 68 && p.facts.startup === "yes") ? "You want security and your own business. We want to get that right." : undefined,
  "clarify-lead": (p) => (v(p, "dir.lead") > 0.6 && v(p, "avo.meetings") > 0.6) ? "You like to lead but not to sit in meetings." : undefined,
  "clarify-care": (p) => (v(p, "dir.support") > 0.62 && v(p, "avo.emotional") > 0.6) ? "You like helping people, and it can weigh on you." : undefined,
  "clarify-study": () => undefined,
  invested: (p) => (p.facts.stage !== "school" && p.facts.field && p.facts.field !== "No particular field") ? `You have already put time into ${p.facts.field.toLowerCase()}. We should not assume you want to stay.` : undefined,
  family: (p) => (p.facts.stage === "school" || p.facts.stage === "student" || p.facts.stage === "early" || p.facts.dependants === "many") ? "Other people's hopes shape career choices more than most of us admit." : undefined,
  hobby: (p) => (p.priorities.passion >= 62) ? "You rate loving the work highly. It helps to test that a little." : undefined,
  "startup-offer": () => "We do not know yet how you feel about risk.",
};
const v = (p: Profile, d: Dim) => dimScore(p, d).value;

/** Follow the user's own path: clarifiers that no longer apply after an edit are dropped. */
export function pruneAnswers(answers: Answer[]): Answer[] {
  const out: Answer[] = [];
  for (const a of answers) {
    if (a.questionId.startsWith("clarify-") && a.questionId !== "clarify-study") {
      const p = buildProfile({ answers: out, extra: [], facts: {}, priorities: {} });
      if (!CONDITIONS[a.questionId]?.(p, out)) continue;
    }
    out.push(a);
  }
  return out;
}

export interface NextStep { done: boolean; question?: Question; reason?: string; progress: number; clarity: number; asked: number; expected: number }

/**
 * Chooses the next question. Core questions come first in order. After that, each remaining question is scored by
 * how unsure we are about what it measures, multiplied by how much that measure would separate the careers still in the running.
 */
export function nextStep(answers: Answer[], careers: LocalCareer[], base: Omit<ProfileInputs, "answers"> = { extra: [], facts: {}, priorities: {} }): NextStep {
  const p = buildProfile({ ...base, answers });
  const seen = new Set(answers.map((a) => a.questionId));
  const asked = answers.length, clear = clarity(p);
  const final = QUESTIONS.filter((q) => q.core === 99 && !seen.has(q.id));
  const core = QUESTIONS.filter((q) => q.core && q.core < 99 && !seen.has(q.id)).sort((a, b) => a.core! - b.core!);
  const expected = clamp(Math.max(asked + core.length + final.length, clear > 0.8 ? MIN_QUESTIONS + 1 : 15), MIN_QUESTIONS, MAX_QUESTIONS);
  const step = (question: Question, reason?: string): NextStep => ({ done: false, question, reason, progress: clamp(asked / expected), clarity: clear, asked, expected });
  if (asked >= MAX_QUESTIONS) return { done: true, progress: 1, clarity: clear, asked, expected: asked };

  const matches = matchAll(p, careers);
  const top = matches.slice(0, 14).map((m) => careers.find((c) => c.slug === m.slug)!);
  const spread = (d: string) => {
    const vals = top.map((c) => { const [g, k] = d.split("."); return g === "dir" ? c.dir[k as never] : g === "abl" ? c.abl[k as never] : g === "sty" ? c.sty[k as never] : g === "avo" ? ((c.friction[k as never] as number | undefined) ?? 0) / 3 : 0.5; }) as number[];
    const m = vals.reduce((a, b) => a + b, 0) / vals.length; return Math.sqrt(vals.reduce((a, b) => a + (b - m) ** 2, 0) / vals.length);
  };
  const pool = QUESTIONS.filter((q) => !q.core && !seen.has(q.id) && q.id !== "clarify-study").flatMap((q) => {
    const cond = CONDITIONS[q.id] as ((p: Profile, a: Answer[]) => string | undefined) | undefined; const why = cond?.(p, answers);
    if (cond && !why) return [];
    const dims = q.dims.flatMap((d) => d === "dir" ? ["dir.investigate", "dir.build", "dir.support", "dir.lead", "dir.create"] : d === "abl" ? ["abl.precision", "abl.people", "abl.leadership"] : d.includes(".") && !d.startsWith("pri") ? [d] : []);
    const gain = dims.length ? dims.reduce((s, d) => s + (1 - dimScore(p, d as Dim).confidence) * (0.12 + spread(d)), 0) / dims.length : 0.12;
    const bonus = q.id.startsWith("clarify-") ? 1 : q.id.startsWith("deep-") ? 0.13 : q.id === "invested" ? 0.16 : q.id === "bad-tuesday" ? 0.1 : q.id === "regret" ? 0.08 : q.id === "family" || q.id === "hobby" ? 0.07 : 0;
    return [{ q, gain: gain + bonus, why }];
  }).sort((a, b) => b.gain - a.gain);
  const nowStudy = !seen.has("clarify-study") && p.facts.study !== undefined && p.facts.study !== "degree" && matches.slice(0, 9).filter((m) => { const c = careers.find((x) => x.slug === m.slug)!; return c.edu.gated && m.parts.education.score < 60; }).length >= 3;

  // Resolve contradictions as soon as they appear, rather than at the end.
  const clash = pool.find((x) => x.q.id.startsWith("clarify-"));
  if (clash && asked >= 6) return step(clash.q, clash.why);
  // Weave one or two situational questions between the practical ones, so it never turns into a form.
  if (core.length && !((asked === 6 || asked === 9) && pool[0])) return step(core[0]);
  if (core.length) return step(pool[0].q, pool[0].why);
  if (nowStudy) return step(QUESTION_BY_ID["clarify-study"], "Several of your closest fits need a licence.");

  const room = MAX_QUESTIONS - asked - final.length;
  const settled = clear >= 0.82 || (clear >= 0.72 && (matches[0]?.score ?? 0) - (matches[7]?.score ?? 0) >= 5);
  const worth = pool[0] && pool[0].gain > (settled ? 0.24 : 0.17);
  if (room > 0 && worth && (asked < MIN_QUESTIONS - final.length || !settled)) return step(pool[0].q, pool[0].why ?? "This one helps us separate your closest matches.");
  if (final.length && asked < MAX_QUESTIONS) return step(final[0]);
  return { done: true, progress: 1, clarity: clear, asked, expected: asked };
}

/** Fills in the options that depend on the person: income steps in their currency, and a skill list worth reading. */
export function personalise(q: Question, answers: Answer[], careers: LocalCareer[]): Question {
  const p = buildProfile({ answers, extra: [], facts: {}, priorities: {} });
  if (q.id === "income") {
    const pack = COUNTRY_PACKS[(p.facts.country ?? "XX") as Country]; const b = pack.incomeBands;
    const words = ["Enough to live simply", "Comfortable", "Well above average", "Among the top earners"], start = ["Very little", "Enough to live simply", "Comfortable", "Well above average"];
    const opts = (list: string[], fmt: (n: number, i: number) => string) => list.map((w, i) => ({ label: b.length ? fmt(b[i], i) : w, value: i }));
    const rows = q.rows!.map((r) => r.key === "startIncome" ? { ...r, options: opts(start, (_, i) => i === 0 ? `Under ${money(b[0] * 0.6, pack)}` : `About ${money(b[i - 1], pack)}`) } : r.key === "targetIncome" ? { ...r, options: opts(words, (n, i) => (i === 3 ? `${money(n, pack)} or more` : `About ${money(n, pack)}`)) } : r);
    return { ...q, rows, help: b.length ? `Before tax, per year, ${pack.inName}. The steps are ours, to compare paths. They are not statistics.` : q.help };
  }
  if (q.id === "skills") return { ...q, options: skillOptions(p, careers).map((s) => ({ id: s.id, label: s.name, hint: s.group })) };
  return q;
}
export function skillOptions(p: Profile, careers: LocalCareer[], n = 24) {
  const count = new Map<string, number>();
  matchAll(p, careers).slice(0, 20).forEach((m, i) => careers.find((c) => c.slug === m.slug)!.skills.forEach((s) => count.set(s.id, (count.get(s.id) ?? 0) + s.level * (1 - i / 30))));
  for (const s of ["spreadsheets", "presenting", "writing", "listening", "project-planning", "ai-tools"]) count.set(s, (count.get(s) ?? 0) + 4);
  return SKILLS.filter((s) => count.has(s.id)).sort((a, b) => count.get(b.id)! - count.get(a.id)!).slice(0, n);
}
export const ANSWERABLE = (q: Question, a: Answer): boolean =>
  a.skipped || (q.kind === "facts" ? Object.keys(a.facts ?? {}).length > 0 : q.kind === "text" ? !!a.text?.trim() : q.kind === "skills" ? a.facts?.skills !== undefined : q.kind === "rank" ? (a.optionIds?.length ?? 0) >= 2 : (a.optionIds?.length ?? 0) > 0);
