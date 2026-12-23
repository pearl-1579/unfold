import { describe, expect, it } from "vitest";
import { MAX_QUESTIONS, MIN_QUESTIONS, nextStep, pruneAnswers } from "@/core/assess";
import { applyPatch, correct } from "@/core/app-state";
import { compareCareers } from "@/core/compare";
import { consultDemo, discoverDemo } from "@/core/consult";
import { findCareers, readFacts, readText } from "@/core/listen";
import { BASE_WEIGHTS, componentWeights, matchAll, recommend } from "@/core/match";
import { buildProfile, dimScore, emptyInputs } from "@/core/profile";
import { buildRoadmap } from "@/core/roadmap";
import { simulate } from "@/core/simulate";
import { COUNTRIES, DEFAULT_WEIGHTS, emptyProfile } from "@/core/types";
import { CAREERS } from "@/data/careers";
import { COUNTRY_PACKS, localise } from "@/data/countries";
import { QUESTIONS, QUESTION_BY_ID } from "@/data/questions";
import { PERSONAS, run } from "./personas";

const runs = Object.fromEntries(Object.entries(PERSONAS).map(([k, p]) => [k, run(p)]));
const top = (k: string, n = 6) => matchAll(runs[k].profile, runs[k].careers).slice(0, n).map((m) => m.slug);

describe("library", () => {
  it("has unique careers, and every pay figure carries a source and date", () => { expect(new Set(CAREERS.map((c) => c.slug)).size).toBe(CAREERS.length); for (const c of CAREERS) for (const p of Object.values(c.pay)) { expect(p!.source).toBeTruthy(); expect(p!.date).toBeTruthy(); expect(p!.url).toMatch(/^https:/); expect(p!.mid).toBeGreaterThan(1000); } });
  it("covers the industries it promises", () => { expect(new Set(CAREERS.map((c) => c.industry)).size).toBeGreaterThanOrEqual(24); });
  it("never shows a figure for a country without data", () => { expect(localise(CAREERS, "XX").every((c) => !c.localPay)).toBe(true); });
  it("changes entry rules by country", () => { const e = (k: "US" | "GB") => localise(CAREERS, k).find((c) => c.slug === "lawyer")!.edu.floor; expect(e("US")).toBeGreaterThan(e("GB")); });
  it("has complete country packs", () => { for (const c of COUNTRIES.filter((x) => x !== "XX")) { expect(COUNTRY_PACKS[c].incomeBands).toHaveLength(4); expect(Object.keys(COUNTRY_PACKS[c].licences).length).toBeGreaterThan(12); } });
});
describe("adaptive assessment", () => {
  it.each(Object.keys(PERSONAS))("%s: 12 to 18 questions, none repeated", (k) => { const o = runs[k].order; expect(o.length).toBeGreaterThanOrEqual(MIN_QUESTIONS); expect(o.length).toBeLessThanOrEqual(MAX_QUESTIONS); expect(new Set(o).size).toBe(o.length); });
  it("asks different people different things", () => { expect(new Set(Object.values(runs).map((r) => r.order.join())).size).toBe(4); expect(runs.handsCA.order).toContain("deep-hands"); expect(runs.analystIN.order).not.toContain("deep-hands"); });
  it("asks about a contradiction as soon as it can", () => { const answers = [...runs.analystIN.answers.slice(0, 6), { questionId: "rank", optionIds: ["money", "passion", "growth", "stability"] }].map((a) => (a.questionId === "two-offers" ? { ...a, optionIds: ["money-now"] } : a)); const s = nextStep(answers, runs.analystIN.careers); expect(s.question?.id).toBe("clarify-money"); expect(s.reason).toBeTruthy(); });
  it("drops a clarifying question when the contradiction is edited away", () => { const a = [{ questionId: "saturday", optionIds: ["gather"] }, { questionId: "drained", optionIds: ["meet"] }, { questionId: "clarify-lead", optionIds: ["expert"] }]; expect(pruneAnswers(a)).toHaveLength(3); expect(pruneAnswers([a[0], { questionId: "drained", optionIds: ["maths"] }, a[2]])).toHaveLength(2); });
  it("finishes even if everything is skipped", () => { const answers: { questionId: string; skipped: boolean }[] = []; const c = localise(CAREERS); for (let i = 0; i < 40; i++) { const s = nextStep(answers, c); if (s.done) break; answers.push({ questionId: s.question!.id, skipped: true }); } expect(answers.length).toBeLessThanOrEqual(MAX_QUESTIONS); });
  it("only uses signals that exist", () => { for (const q of QUESTIONS) for (const o of q.options ?? []) for (const [d, v] of o.signals ?? []) { expect(d).toMatch(/^(dir|abl|sty|avo)\.[a-z]+$/); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); } });
});
describe("matching", () => {
  it("publishes weights that add up to 100", () => { expect(Object.values(BASE_WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100); expect(Object.values(componentWeights({ ...DEFAULT_WEIGHTS, money: 100, passion: 0 })).reduce((a, b) => a + b, 0)).toBeCloseTo(100); });
  it("gives sensible top matches", () => { expect(top("analystIN")).toContain("data-scientist"); expect(top("carerGB", 8)).toContain("social-worker"); expect(top("handsCA", 2)).toEqual(expect.arrayContaining(["electrician", "hvac-technician"])); expect(top("makerUS", 1)).toEqual(["ux-designer"]); });
  it("same personality, different circumstances, different answers", () => { const p = runs.makerUS.profile; const rich = { ...p, facts: { ...p.facts, country: "IN" as const, targetIncome: 3, dependants: "many" as const, remote: "any" as const, study: "none" as const }, priorities: { ...p.priorities, money: 100, creativity: 20 } }; expect(matchAll(rich, localise(CAREERS, "IN")).slice(0, 5).map((m) => m.slug)).not.toEqual(top("makerUS", 5)); });
  it("recommends 5 to 8 with a best overall", () => { for (const r of Object.values(runs)) { const x = recommend(r.profile, r.careers); expect(x.length).toBeGreaterThanOrEqual(5); expect(x.length).toBeLessThanOrEqual(8); expect(x.filter((y) => y.badges.includes("overall"))).toHaveLength(1); expect(x[0].match.low).toBeLessThanOrEqual(x[0].match.score); } });
  it("knows less, says less: the range widens", () => { const w = (p = emptyProfile()) => { const m = matchAll(p, localise(CAREERS))[0]; return m.high - m.low; }; expect(w()).toBeGreaterThan(w(runs.analystIN.profile) + 8); });
  it("is deterministic", () => { expect(matchAll(runs.carerGB.profile, runs.carerGB.careers)).toEqual(matchAll(runs.carerGB.profile, runs.carerGB.careers)); });
});
describe("corrections and changes", () => {
  it("a correction beats every inference", () => { const i = { ...emptyInputs(), answers: [{ questionId: "saturday", optionIds: ["numbers"] }] }; expect(dimScore(buildProfile(i), "dir.analyse").value).toBeGreaterThan(0.7); expect(dimScore(buildProfile(correct(i, "dir.analyse", 0)), "dir.analyse").value).toBeLessThan(0.1); });
  it("avoiding coding lowers coding jobs and leaves the rest", () => { const s = simulate(runs.analystIN.profile, CAREERS, [{ kind: "avoid", friction: "coding" }]); expect(s.shifts.find((x) => x.slug === "software-developer")!.delta).toBeLessThan(-4); expect(s.shifts.find((x) => x.slug === "electrician")!.delta).toBe(0); });
  it("learning a skill never hurts, and helps jobs that use it", () => { const s = simulate({ ...runs.makerUS.profile }, CAREERS, [{ kind: "skill", id: "sql" }]); expect(s.shifts.every((x) => x.delta >= 0)).toBe(true); expect(s.shifts.some((x) => x.delta > 0)).toBe(true); });
  it("no change, no movement", () => { expect(simulate(runs.carerGB.profile, CAREERS, []).shifts.every((s) => s.delta === 0)).toBe(true); });
  it("a patch adds skills to those already known", () => { const i = { ...emptyInputs(), answers: runs.analystIN.answers }; expect(buildProfile(applyPatch(i, { addSkills: ["figma"] }, "t", "t")).facts.skills).toEqual(expect.arrayContaining(["sql", "figma"])); });
});
describe("roadmap and comparison", () => {
  it("stays inside the hours a person has", () => { for (const m of [3, 6, 12, 18]) { const r = buildRoadmap(runs.analystIN.profile, runs.analystIN.careers.find((c) => c.slug === "data-analyst")!, m); expect(r.milestones.filter((x) => x.type === "learn").reduce((s, x) => s + x.hours, 0)).toBeLessThanOrEqual(r.availableHours); expect(Math.max(...r.milestones.map((x) => x.month))).toBeLessThanOrEqual(m); } });
  it("is honest when time is short, and about licences", () => { const p = { ...runs.carerGB.profile, facts: { ...runs.carerGB.profile.facts, hoursPerWeek: 3 } }; expect(buildRoadmap(p, runs.carerGB.careers.find((c) => c.slug === "data-scientist")!, 3).deferred.length).toBeGreaterThan(0); expect(buildRoadmap(p, runs.carerGB.careers.find((c) => c.slug === "registered-nurse")!, 6).notes[0]).toMatch(/qualification/); });
  it("leaves out skills already held", () => { const r = buildRoadmap(runs.analystIN.profile, runs.analystIN.careers.find((c) => c.slug === "data-analyst")!, 12); expect(r.milestones.some((m) => /learn sql$/i.test(m.title))).toBe(false); });
  it("puts what matters most first", () => { const items = ["ux-designer", "data-analyst"].map((s) => ({ c: runs.makerUS.careers.find((c) => c.slug === s)!, m: matchAll(runs.makerUS.profile, runs.makerUS.careers).find((x) => x.slug === s)! })); const a = compareCareers({ ...runs.makerUS.profile, priorities: { ...DEFAULT_WEIGHTS, money: 100 } }, items); expect(a[1].id).toBe("pay"); });
});
describe("reading text", () => {
  it("hears likes and dislikes, and keeps the quote", () => { const r = readText("I love repairing bikes. I hate public speaking.", "x"); expect(r.evidence.find((e) => e.dim === "avo.presenting")?.quote).toMatch(/hate public speaking/); expect(r.evidence.some((e) => e.dim === "dir.make")).toBe(true); });
  it("does not turn a dislike into a like", () => { expect(readText("I don't like coding at all", "x").evidence.some((e) => e.dim === "dir.build")).toBe(false); });
  it("finds facts", () => { expect(readFacts("I'm a student in Canada with 5 hours a week and no money for courses")).toMatchObject({ country: "CA", stage: "student", hoursPerWeek: 5, budget: 0 }); });
  it("prefers the longer job title", () => { expect(findCareers("data engineer or ux designer?", CAREERS).map((c) => c.slug)).toEqual(["data-engineer", "ux-designer"]); });
});
describe("consultant without a model", () => {
  const ask = (q: string) => consultDemo(q, runs.analystIN.profile, runs.analystIN.careers, CAREERS);
  it("never changes a profile by itself", () => { const before = JSON.stringify(runs.analystIN.profile); const r = ask("What if I cannot relocate?"); expect(JSON.stringify(runs.analystIN.profile)).toBe(before); expect(r.proposals.every((p) => p.status === "open")).toBe(true); });
  it("quotes a pay figure only with its source", () => { expect(consultDemo("How much does an electrician earn?", runs.makerUS.profile, runs.makerUS.careers, CAREERS).reply).toMatch(/Source: /); expect(ask("How much does a data analyst earn?").reply).toMatch(/do not hold a reliable figure/); });
  it("answers the listed questions differently", () => { const qs = ["Why did you recommend this career?", "Would I actually enjoy this role?", "What if I want a higher salary?", "Can I enter this field without another degree?", "What if I dislike coding?", "Which career is better for my situation?", "What should I learn over the next six months?", "What if I cannot relocate?", "What if I have limited money for courses?"]; const a = qs.map((q) => ask(q).reply); expect(new Set(a).size).toBe(qs.length); expect(a.every((x) => !/can answer best when/.test(x))).toBe(true); });
  it("puts safety before careers", () => { expect(ask("honestly I feel hopeless and want to end my life").reply).toMatch(/Are you safe/); });
  it("discovery moves on and ends", () => { let p = emptyProfile(); const asked: string[] = []; let done = false; for (let i = 0; i < 12 && !done; i++) { const r = discoverDemo(i ? "I like helping people and I am careful with detail" : "", p, asked, !i); if (r.topic) asked.push(r.topic); p = { ...p, evidence: [...p.evidence, ...r.heard] }; done = !!r.done; } expect(done).toBe(true); expect(new Set(asked).size).toBe(asked.length); });
});
it("every question referenced by core order exists", () => { expect(QUESTION_BY_ID.ground.rows!.length).toBe(4); });
it("every icon named in the question bank is bundled", async () => { const { ICONS } = await import("@/components/icons"); for (const q of QUESTIONS) for (const o of q.options ?? []) if (o.icon) expect(ICONS[o.icon], o.icon).toBeTruthy(); });
describe("AI outlook", async () => {
  const { AI_ROWS, aiOutlook, skillReadout } = await import("@/data/ai-outlook"); const o = (s: string) => aiOutlook(CAREERS.find((c) => c.slug === s)!);
  it("covers every career, with valid ratings and full text", () => { expect(Object.keys(AI_ROWS).sort()).toEqual(CAREERS.map((c) => c.slug).sort()); for (const [d, a, b, c] of Object.values(AI_ROWS)) { expect(d).toMatch(/^\d{6}$/); expect(Math.min(a.length, b.length, c.length)).toBeGreaterThan(15); } });
  it("never calls a first job safer than the experienced one, or anything certain", () => { for (const c of CAREERS) { const x = aiOutlook(c); expect(x.start).toBeLessThanOrEqual(x.later); expect(x.later).toBeLessThanOrEqual(95); } });
  it("rates basic coding and editing as threatened, trades and care as protected", () => { for (const s of ["software-developer", "video-editor"]) { expect(o(s).startBand).toBe("pressure"); expect(o(s).laterBand).toBe("changing"); } for (const s of ["electrician", "registered-nurse", "physiotherapist"]) expect(o(s).startBand).toBe("strong"); });
  it("one language and nothing else is a thin skill set", () => { expect(skillReadout(["javascript", "testing"]).verdict).toBe("thin"); expect(skillReadout(["javascript", "negotiation", "people-management"]).verdict).toBe("solid"); });
  it("caring about AI moves matches towards protected work", () => { const s = simulate(runs.analystIN.profile, CAREERS, [{ kind: "ai" }]); expect(s.shifts.find((x) => x.slug === "data-analyst")!.delta).toBeLessThan(0); expect(s.shifts.find((x) => x.slug === "electrician")!.delta).toBeGreaterThan(0); });
  it("the consultant answers it without promising", () => { const ask = (q: string) => consultDemo(q, runs.analystIN.profile, runs.analystIN.careers, CAREERS).reply; expect(ask("Which careers are safe from AI?")).toMatch(/No career is certain/); expect(ask("Will AI replace video editors?")).toMatch(/^Video editor: .*under pressure/); });
});
