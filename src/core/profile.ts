import { ABILITIES, DEFAULT_WEIGHTS, DIRECTIONS, FRICTIONS, PRIORITIES, STYLES, type Ability, type Answer, type Dim, type Direction, type Evidence, type Facts, type Friction, type Priority, type Profile, type Score, type Style, type Weights } from "./types";
import { QUESTION_BY_ID } from "../data/questions";

export const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

/** Everything we store about a person's inputs. The profile is always derived from this, never edited directly. */
export interface ProfileInputs {
  answers: Answer[];
  /** from conversations and from the user correcting us */
  extra: Evidence[];
  facts: Facts;
  priorities: Partial<Weights>;
}
export const emptyInputs = (): ProfileInputs => ({ answers: [], extra: [], facts: {}, priorities: {} });

const RANK_VALUES = [95, 84, 72, 62];

export function buildProfile(inputs: ProfileInputs): Profile {
  const evidence: Evidence[] = [];
  let facts: Facts = {};
  const votes: Partial<Record<Priority, { sum: number; w: number }>> = {};
  const vote = (p: Priority, v: number, w: number) => { const x = (votes[p] ??= { sum: 0, w: 0 }); x.sum += v * w; x.w += w; };
  let stated = false;

  for (const a of inputs.answers) {
    const q = QUESTION_BY_ID[a.questionId];
    if (!q || a.skipped) continue;
    if (a.facts) facts = { ...facts, ...a.facts };
    if (q.kind === "rank" && a.optionIds?.length) {
      stated = true;
      for (const p of PRIORITIES) { const i = a.optionIds.indexOf(p); vote(p, i >= 0 ? RANK_VALUES[i] ?? 60 : 34, 2); }
    } else for (const id of a.optionIds ?? []) {
      const o = q.options?.find((x) => x.id === id);
      if (!o) continue;
      for (const [dim, value, weight] of o.signals ?? []) evidence.push({ dim, value, weight: weight ?? 0.6, source: "answer", ref: q.id, quote: o.label });
      for (const [p, v] of Object.entries(o.priorities ?? {})) { stated = true; vote(p as Priority, v as number, q.id.startsWith("clarify") ? 3 : 1); }
      if (o.facts) facts = { ...facts, ...o.facts };
    }
    if (a.heard) evidence.push(...a.heard);
  }
  evidence.push(...inputs.extra);
  facts = { ...facts, ...inputs.facts };

  const priorities = { ...DEFAULT_WEIGHTS };
  for (const p of PRIORITIES) {
    const v = votes[p];
    if (v) priorities[p] = Math.round((v.sum + 50 * 0.3) / (v.w + 0.3));
    if (inputs.priorities[p] !== undefined) { priorities[p] = inputs.priorities[p]!; stated = true; }
  }
  return { facts, evidence, priorities, prioritiesStated: stated };
}

const PRIOR = 0.7;
export function dimScore(p: Profile, dim: Dim): Score {
  const all = p.evidence.filter((e) => e.dim === dim);
  // A correction by the user replaces everything inferred before it.
  const lastFix = all.map((e) => e.source).lastIndexOf("correction");
  const evidence = lastFix >= 0 ? all.slice(lastFix) : all;
  // We start from the middle, except for dislikes, which we do not assume.
  const start = dim.startsWith("avo.") ? 0.2 : 0.45;
  let sum = start * PRIOR, w = PRIOR;
  for (const e of evidence) { sum += e.value * e.weight; w += e.weight; }
  const total = w - PRIOR;
  return { value: sum / w, confidence: total / (total + 1.1), evidence };
}
export const directions = (p: Profile) => Object.fromEntries(DIRECTIONS.map((d) => [d, dimScore(p, `dir.${d}`)])) as Record<Direction, Score>;
export const abilities = (p: Profile) => Object.fromEntries(ABILITIES.map((d) => [d, dimScore(p, `abl.${d}`)])) as Record<Ability, Score>;
export const styles = (p: Profile) => Object.fromEntries(STYLES.map((d) => [d, dimScore(p, `sty.${d}`)])) as Record<Style, Score>;
export const frictions = (p: Profile) => Object.fromEntries(FRICTIONS.map((d) => [d, dimScore(p, `avo.${d}`)])) as Record<Friction, Score>;

/** Where someone points on the eight-way dial, in degrees clockwise from the top, and how sharply. */
export function bearing(vec: Record<Direction, number>): { angle: number; focus: number } {
  const vals = DIRECTIONS.map((d) => vec[d]);
  const mean = vals.reduce((a, b) => a + b, 0) / 8;
  let x = 0, y = 0, sum = 0;
  vals.forEach((v, i) => { const m = Math.max(0, v - mean); const a = (i * Math.PI) / 4; x += Math.sin(a) * m; y += Math.cos(a) * m; sum += m; });
  return { angle: ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360, focus: sum ? Math.hypot(x, y) / sum : 0 };
}

/** 0..1: how much we know, across everything the matching needs. */
export function clarity(p: Profile): number {
  const avg = (s: Score[]) => s.reduce((a, b) => a + b.confidence, 0) / s.length;
  const top = (s: Score[], n: number) => avg([...s].sort((a, b) => b.confidence - a.confidence).slice(0, n));
  const f = p.facts;
  const known = [f.country, f.stage, f.education, f.targetIncome, f.hoursPerWeek, f.budget, f.study, f.remote, f.skills].filter((x) => x !== undefined).length / 9;
  return clamp(0.32 * top(Object.values(directions(p)), 4) / 0.62 + 0.2 * top(Object.values(abilities(p)), 4) / 0.55 + 0.14 * avg(Object.values(styles(p))) / 0.45 + 0.24 * known + 0.1 * (p.prioritiesStated ? 1 : 0));
}

export const LABELS = {
  dir: {
    investigate: ["Investigate", "finding out why"], analyse: ["Analyse", "making sense of numbers"], build: ["Build", "making technology work"], make: ["Make", "working with your hands"],
    organise: ["Organise", "putting things in order"], lead: ["Lead", "moving people and deals forward"], support: ["Support", "helping people directly"], create: ["Create", "making original things"],
  } as Record<Direction, [string, string]>,
  doing: { investigate: "investigating", analyse: "analysing", build: "building", make: "making", organise: "organising", lead: "leading", support: "supporting", create: "creating" } as Record<Direction, string>,
  abl: { numeracy: "Numbers", language: "Words", visual: "Eye for design", systems: "How things work", people: "Reading people", leadership: "Taking charge", precision: "Precision", strategy: "Thinking ahead" } as Record<Ability, string>,
  sty: {
    autonomy: ["With the group", "On your own terms"], structure: ["Open-ended", "Clear and planned"], pace: ["Steady", "Fast"], social: ["Quiet focus", "Around people"], risk: ["Safe bets", "Bold bets"], evidence: ["Instinct first", "Evidence first"],
  } as Record<Style, [string, string]>,
  pri: { money: "Money", passion: "Passion", stability: "Stability", growth: "Growth", flexibility: "Flexibility", creativity: "Creativity", recognition: "Recognition", impact: "Social impact" } as Record<Priority, string>,
  avo: { coding: "coding", maths: "heavy maths", presenting: "speaking to a room", selling: "selling", meetings: "constant meetings", desk: "a desk all day", shifts: "nights and on-call", clinical: "illness and injury", emotional: "carrying others' distress", routine: "repetitive work", writing: "long writing", physical: "physical work" } as Record<Friction, string>,
};
export const dimLabel = (d: Dim): string => {
  const [g, k] = d.split(".") as ["dir" | "abl" | "sty" | "avo", never];
  const v = LABELS[g][k] as unknown; return g === "avo" ? `Avoids ${v}` : g === "sty" ? `${(v as string[])[0]} / ${(v as string[])[1].toLowerCase()}` : Array.isArray(v) ? v[0] : (v as string);
};

/** Lower-cases a title for use mid-sentence, but leaves "UX", "HR" and "AI" alone. */
export const inline = (s: string) => (/^[A-Z][A-Z0-9]/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
export const withArticle = (s: string) => `${/^(HR|AI)/.test(s) || (/^[AEIOU]/i.test(s) && !/^(UX|U[a-z]i)/.test(s)) ? "an" : "a"} ${inline(s)}`;
