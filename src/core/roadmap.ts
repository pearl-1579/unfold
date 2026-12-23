import type { LocalCareer } from "../data/countries";
import { COUNTRY_PACKS } from "../data/countries";
import { SKILL_BY_ID } from "../data/skills";
import { aiOutlook } from "../data/ai-outlook";
import { fieldFits, skillCoverage } from "./match";
import type { Profile } from "./types";

export const DURATIONS = [3, 6, 12, 18] as const;
export type MilestoneType = "learn" | "project" | "portfolio" | "certificate" | "study" | "interview" | "search" | "check";
export interface Milestone {
  key: string; month: number; phase: string; type: MilestoneType; title: string; detail: string; hours: number;
  resources: { title: string; url: string; cost: string }[]; done: boolean;
}
export interface Roadmap {
  careerSlug: string; careerTitle: string; country: string; months: number; hoursPerWeek: number;
  from: string; have: string[]; gaps: { name: string; hours: number; partial: boolean }[];
  totalHours: number; availableHours: number; realisticMonths: number; fits: boolean;
  notes: string[]; deferred: string[]; milestones: Milestone[];
}
const STAGE = { school: "Finishing school", student: "Studying", early: "A few years into work", experienced: "Experienced", switching: "Ready to switch", returning: "Coming back after a break" };

/** Plans backwards from the hours a person really has. If it does not fit, it says so and shows what was left out. */
export function buildRoadmap(p: Profile, c: LocalCareer, months: number): Roadmap {
  const f = p.facts, pack = COUNTRY_PACKS[c.country], hpw = f.hoursPerWeek ?? 6;
  const cover = skillCoverage(f.skills, c);
  const available = Math.round(hpw * 4.33 * months);
  const gated = c.edu.gated && ((f.education ?? 1) < c.edu.floor || (c.edu.floor >= 3 && !fieldFits(f.field, c)));
  const notes: string[] = [], deferred: string[] = [], ms: Omit<Milestone, "key" | "done">[] = [];
  const at = (share: number) => Math.min(months, Math.max(1, Math.ceil(share * months)));

  const LEARN = gated ? 0.35 : 0.6;
  // Core skills first; within a level, finish the ones already half known.
  const plan = cover.gaps.slice().sort((a, b) => b.level - a.level || Number(b.partial) - Number(a.partial) || a.hours - b.hours);
  let used = 0; const taken: typeof plan = [];
  for (const g of plan) {
    const left = available * LEARN - used; if (left < 8) { deferred.push(SKILL_BY_ID[g.id].name); continue; }
    const hours = Math.round(Math.min(g.hours, Math.max(8, left))); used += hours; taken.push({ ...g, hours });
  }
  const cap = c.projects;
  ms.push({ month: 1, phase: "Get your bearings", type: "check", title: "Talk to two people who do this job", detail: `Ask what last week looked like, not whether they like it. Useful starting points: ${c.entry.slice(0, 2).join(" or ").toLowerCase()} roles near you.`, hours: 4, resources: [] });
  if (gated) {
    ms.push({ month: at(0.15), phase: "Get your bearings", type: "study", title: `Shortlist three approved programmes ${pack.inName}`, detail: `${c.edu.text}${c.licence ? ` ${c.licence}` : ""} Check entry requirements, fees, funding and application dates.`, hours: 8, resources: [] });
    ms.push({ month: at(0.45), phase: "Build the base", type: "study", title: "Prepare and send your applications", detail: "Statement, references, any entrance exam, and proof of relevant experience.", hours: 14, resources: [] });
  }
  let run = 0;
  taken.forEach((g) => {
    run += g.hours; const s = SKILL_BY_ID[g.id];
    const learn = f.budget === 0 ? s.learn.filter((l) => l.cost !== "paid") : s.learn;
    ms.push({ month: at((run / Math.max(used, 1)) * 0.68), phase: "Build the base", type: "learn", title: g.partial ? `Extend into ${s.name.toLowerCase()}` : `Learn ${s.name.toLowerCase()}`, detail: `${g.partial ? "You already know a neighbouring skill, so this should go faster. " : ""}Prove it to yourself: ${s.practice}`, hours: g.hours, resources: learn });
  });
  if (months >= 6 || !gated) ms.push({ month: at(0.4), phase: "Show the work", type: "project", title: cap[0], detail: "Keep it small enough to finish. Finished beats ambitious.", hours: Math.round(available * 0.09), resources: [] });
  if (months >= 6 && cap[1]) ms.push({ month: at(0.7), phase: "Show the work", type: "project", title: cap[1], detail: "Do this one for or with someone else, so there is real feedback in it.", hours: Math.round(available * 0.1), resources: [] });
  if (months >= 12 && cap[2]) ms.push({ month: at(0.82), phase: "Show the work", type: "project", title: cap[2], detail: "The one you will talk about in interviews.", hours: Math.round(available * 0.08), resources: [] });
  const ai = aiOutlook(c);
  if (ai.startBand !== "strong") ms.push({ month: at(0.6), phase: "Show the work", type: "project", title: "Do one real task with AI, then beat it", detail: `Let AI do the easy version first. Here that is: ${ai.takes.toLowerCase()}. Write down what it got wrong and what you added. Then lean into the part that stays human: ${ai.stays.charAt(0).toLowerCase() + ai.stays.slice(1)}.`, hours: 8, resources: [] });
  ms.push({ month: at(0.78), phase: "Show the work", type: "portfolio", title: "Write up what you did in one place", detail: "For each piece: the problem, what you tried, what failed, what changed. One page each.", hours: 8, resources: [] });
  const cert = c.certs.find((x) => !/^none|^nothing|depends/i.test(x));
  if (cert && months >= 6) {
    if ((f.budget ?? 1) === 0 && !/licence|registration|certificate for/i.test(cert)) notes.push(`${cert} costs money, so it is left out. Finished work can stand in for it.`);
    else ms.push({ month: at(0.85), phase: "Show the work", type: "certificate", title: `Decide on ${cert}`, detail: `Look at ten real adverts ${pack.inName}. If fewer than three ask for it, skip it.${c.licence && !gated ? ` Licence note: ${c.licence}` : ""}`, hours: 10, resources: [] });
  }
  ms.push({ month: at(0.88), phase: "Get in", type: "interview", title: "Practise the interview out loud, five times", detail: `Prepare four true stories. One should answer: “tell me about ${c.days[0].toLowerCase()}”.`, hours: 10, resources: [] });
  ms.push({ month: at(0.92), phase: "Get in", type: "search", title: `Apply to ${months <= 3 ? 10 : 20} well-chosen openings`, detail: `Aim for ${c.entry.join(", ").toLowerCase()}. Tailor the first five lines each time.`, hours: 14, resources: pack.jobs.map((j) => ({ title: j.title, url: j.url, cost: "free" })) });
  ms.push({ month: months, phase: "Get in", type: "check", title: "Look back and choose: continue, adjust or stop", detail: "What gave you energy, and what did you avoid? Changing course here counts as a good result.", hours: 2, resources: [] });

  const needed = cover.gapHours / LEARN, realistic = Math.max(gated ? c.months[0] : 2, Math.ceil(needed / (hpw * 4.33)));
  const fits = !deferred.length && !gated;
  if (gated) notes.push(`${c.title} needs an approved qualification${c.licence ? " and a licence" : ""}, usually ${c.months[0]} to ${c.months[1]} months. This plan gets you to a strong application, not to the finish.`);
  if (deferred.length) notes.push(`At ${hpw} hours a week, ${months} months leaves no room for ${deferred.join(", ")}. About ${realistic} months would cover everything.`);
  if ((f.budget ?? 1) <= 1) notes.push(`Built around free resources. ${pack.training[0].title}: ${pack.training[0].note}`);
  if (cover.has.length) notes.push(`${cover.has.map((s) => SKILL_BY_ID[s].name).join(", ")} are not in the plan because you already have them.`);
  if (ai.startBand === "pressure") notes.push(`First jobs here are under pressure from AI. ${ai.move}`);
  notes.push("Hours are our estimates. Adjust after your first month.");
  const order = ["Get your bearings", "Build the base", "Show the work", "Get in"];
  const milestones = ms.sort((a, b) => a.month - b.month || order.indexOf(a.phase) - order.indexOf(b.phase)).map((m, i) => ({ ...m, key: `m${i}`, done: false }));
  return {
    careerSlug: c.slug, careerTitle: c.title, country: c.country, months, hoursPerWeek: hpw, from: `${STAGE[f.stage ?? "early"]}${f.field && f.field !== "No particular field" ? `, ${f.field.toLowerCase()}` : ""}`,
    have: cover.has.map((s) => SKILL_BY_ID[s].name), gaps: cover.gaps.map((g) => ({ name: SKILL_BY_ID[g.id].name, hours: g.hours, partial: g.partial })),
    totalHours: milestones.reduce((s, m) => s + m.hours, 0), availableHours: available, realisticMonths: realistic, fits, notes, deferred, milestones,
  };
}
