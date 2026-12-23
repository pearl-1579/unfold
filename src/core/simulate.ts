import { localise, type LocalCareer, COUNTRY_PACKS } from "../data/countries";
import { SKILL_BY_ID, SKILLS } from "../data/skills";
import { COMPONENTS, type Career, type Component, type Country, type Match, type Profile, type Weights } from "./types";
import { COMPONENT_LABELS, matchAll } from "./match";
import { clamp } from "./profile";

export type Scenario =
  | { kind: "skill"; id: string } | { kind: "degree"; level: number; field?: string } | { kind: "remote" } | { kind: "priority"; more: keyof Weights; less?: keyof Weights }
  | { kind: "avoid"; friction: "coding" | "maths" | "shifts" | "selling" | "presenting" | "desk" } | { kind: "hours"; value: number } | { kind: "leave"; industry: string } | { kind: "budget"; value: number } | { kind: "stay" } | { kind: "ai" } | { kind: "country"; value: Country };

export const scenarioKey = (s: Scenario) => `${s.kind}:${"id" in s ? s.id : "value" in s ? s.value : "more" in s ? s.more : "friction" in s ? s.friction : "industry" in s ? s.industry : "level" in s ? s.level : ""}`;
export function scenarioLabel(s: Scenario): string {
  switch (s.kind) {
    case "skill": { const n = SKILL_BY_ID[s.id]?.name ?? s.id; return `I learn ${/^[A-Z][a-z]/.test(n) && !["Python", "Linux", "Figma", "Git", "JavaScript"].some((x) => n.startsWith(x)) ? n[0].toLowerCase() + n.slice(1) : n}`; }
    case "degree": return s.field ? `I complete a master's in ${s.field.toLowerCase()}` : "I complete another degree";
    case "remote": return "I only work remotely";
    case "priority": return s.less ? `I put ${s.more} above ${s.less}` : `I put ${s.more} first`;
    case "avoid": return `I avoid ${({ coding: "coding", maths: "heavy maths", shifts: "nights and on-call", selling: "selling", presenting: "public speaking", desk: "desk work" })[s.friction]}`;
    case "hours": return `I have ${s.value} hours a week`;
    case "leave": return `I leave ${s.industry.toLowerCase()}`;
    case "budget": return s.value === 0 ? "I have no money for courses" : "I can pay for training";
    case "stay": return "I cannot move for work";
    case "ai": return "I want work AI cannot easily take";
    case "country": return `I work ${COUNTRY_PACKS[s.value].inName}`;
  }
}

/** Changes the profile, never the scores. Whatever moves, moves because an input changed. */
export function applyScenario(p: Profile, s: Scenario): Profile {
  const f = { ...p.facts }; let priorities = p.priorities, evidence = p.evidence;
  switch (s.kind) {
    case "skill": f.skills = [...new Set([...(f.skills ?? []), s.id])]; break;
    case "degree": f.education = Math.max(f.education ?? 1, s.level); if (s.field) f.field = s.field; break;
    case "remote": f.remote = "remote"; break;
    case "priority": priorities = { ...priorities, [s.more]: 95, ...(s.less ? { [s.less]: 15 } : {}) }; break;
    case "avoid": evidence = [...evidence, { dim: `avo.${s.friction}`, value: 1, weight: 4, source: "correction", ref: "what-if", quote: scenarioLabel(s) }]; break;
    case "hours": f.hoursPerWeek = s.value; break;
    case "budget": f.budget = s.value; break;
    case "stay": f.relocate = "no"; break;
    case "ai": f.aiConcern = "high"; break;
    case "country": f.country = s.value; break;
    case "leave": break;
  }
  return { ...p, facts: f, priorities, evidence, prioritiesStated: p.prioritiesStated || s.kind === "priority" };
}

export interface Shift { slug: string; before: Match; after: Match; rankBefore: number; rankAfter: number; delta: number; because: string }
export interface Simulation { shifts: Shift[]; up: Shift[]; down: Shift[]; top: Shift[]; summary: string; profile: Profile; careers: LocalCareer[] }

export function explainShift(before: Match, after: Match): string {
  let best: { k: Component; x: number } = { k: "interest", x: 0 };
  for (const k of COMPONENTS) { const x = (after.parts[k].score * after.parts[k].weight - before.parts[k].score * before.parts[k].weight) / 100; if (Math.abs(x) > Math.abs(best.x)) best = { k, x }; }
  const a = before.parts[best.k], b = after.parts[best.k]; const newFlag = after.flags.find((f) => f.kind === "conflict" && !before.flags.some((g) => g.text === f.text));
  if (newFlag) return newFlag.text;
  if (Math.abs(a.score - b.score) >= 3) return `${COMPONENT_LABELS[best.k]} went from ${a.score} to ${b.score}. ${b.note}`;
  if (Math.abs(best.x) < 0.3) return "Barely moves. Nothing you changed matters much for this one.";
  return `${COMPONENT_LABELS[best.k]} now counts for ${Math.round(b.weight)}% of the score instead of ${Math.round(a.weight)}%, and this career scores ${b.score} there.`;
}

export function simulate(p: Profile, careers: Career[], scenarios: Scenario[]): Simulation {
  const from = localise(careers, p.facts.country);
  const next = scenarios.reduce(applyScenario, p);
  const to = localise(careers, next.facts.country);
  const left = new Set(scenarios.flatMap((s) => (s.kind === "leave" ? [s.industry] : [])));
  const before = matchAll(p, from);
  let after = matchAll(next, to);
  if (left.size) { const ind = new Map(to.map((c) => [c.slug, c.industry])); after = after.filter((m) => !left.has(ind.get(m.slug)!)); }
  const ra = new Map(after.map((m, i) => [m.slug, i])), rb = new Map(before.map((m, i) => [m.slug, i])), mb = new Map(before.map((m) => [m.slug, m]));
  const shifts = after.map((m): Shift => { const b = mb.get(m.slug)!; return { slug: m.slug, before: b, after: m, rankBefore: rb.get(m.slug)! + 1, rankAfter: ra.get(m.slug)! + 1, delta: m.score - b.score, because: explainShift(b, m) }; });
  const seen = shifts.filter((s) => s.rankBefore <= 20 || s.rankAfter <= 20);
  const up = seen.filter((s) => s.delta >= 2).sort((a, b) => b.delta - a.delta).slice(0, 5), down = seen.filter((s) => s.delta <= -2).sort((a, b) => a.delta - b.delta).slice(0, 5);
  const title = (s: string) => careers.find((c) => c.slug === s)!.title;
  const summary = !scenarios.length ? "Pick a change to see what moves." : before[0].slug === after[0].slug
    ? `${title(after[0].slug)} stays on top${up.length || down.length ? `. ${up.length ? `${title(up[0].slug)} gains most` : `${title(down[0].slug)} loses most`}.` : ". Your matches are steady against this change."}`
    : `${title(after[0].slug)} replaces ${title(before[0].slug)} at the top.`;
  return { shifts, up, down, top: shifts.slice(0, 8), summary, profile: next, careers: to };
}

/** Skills that would lift this person's current favourites, best return per hour first. */
export function usefulSkills(p: Profile, careers: LocalCareer[], n = 5) {
  const top = matchAll(p, careers).slice(0, 10); const have = new Set(p.facts.skills);
  return SKILLS.filter((s) => !have.has(s.id)).map((s) => ({ s, x: top.reduce((t, m, i) => t + (careers.find((c) => c.slug === m.slug)!.skills.find((k) => k.id === s.id)?.level ?? 0) * (1 - i * 0.07), 0) / Math.sqrt(clamp(s.hours, 20, 300)) }))
    .filter((x) => x.x > 0).sort((a, b) => b.x - a.x).slice(0, n).map((x) => x.s);
}
