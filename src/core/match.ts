import type { LocalCareer } from "../data/countries";
import { COUNTRY_PACKS } from "../data/countries";
import { aiOutlook, BANDS, PROTECTIONS } from "../data/ai-outlook";
import { SKILL_BY_ID } from "../data/skills";
import { ABILITIES, COMPONENTS, DIRECTIONS, FRICTIONS, STYLES, type BadgeId, type Component, type Facts, type ComponentScore, type Dim, type Evidence, type Match, type Priority, type Profile, type Recommendation, type Score, type Weights } from "./types";
import { abilities, bearing, clamp, dimScore, directions, frictions, LABELS, styles } from "./profile";

/** Published starting weights. They add up to 100 before a person's priorities bend them. */
export const BASE_WEIGHTS: Record<Component, number> = { interest: 18, personality: 9, strengths: 13, skills: 7, financial: 12, lifestyle: 9, education: 9, growth: 6, constraints: 7, learning: 4, future: 6 };
export const COMPONENT_LABELS: Record<Component, string> = {
  interest: "Interests", personality: "Working style and values", strengths: "Strengths", skills: "Skills you have", financial: "Money", lifestyle: "Life around work", education: "Education route", growth: "Room to grow", constraints: "Your limits", learning: "Time to get ready", future: "Holding up against AI",
};

/** How each priority bends the weights. 50 leaves them alone, 100 nearly doubles, 0 nearly removes. */
export function componentWeights(p: Weights, aiConcern?: Facts["aiConcern"]): Record<Component, number> {
  const t = (k: Priority) => (p[k] - 50) / 50;
  const bend = (base: number, x: number) => base * clamp(1 + x, 0.2, 2.4);
  const w = {
    ...BASE_WEIGHTS,
    interest: bend(BASE_WEIGHTS.interest, 0.85 * t("passion")),
    financial: bend(BASE_WEIGHTS.financial, 1.25 * t("money")),
    lifestyle: bend(BASE_WEIGHTS.lifestyle, 1.05 * t("flexibility")),
    growth: bend(BASE_WEIGHTS.growth, 1.3 * t("growth")),
    future: BASE_WEIGHTS.future * (aiConcern === "high" ? 2.8 : aiConcern === "low" ? 0.2 : 1),
    personality: bend(BASE_WEIGHTS.personality, 0.45 * (t("stability") + t("creativity") + t("recognition") + t("impact")) + 0.5 * Math.max(0, t("stability"), t("creativity"), t("recognition"), t("impact"))),
  };
  const total = COMPONENTS.reduce((s, k) => s + w[k], 0);
  return Object.fromEntries(COMPONENTS.map((k) => [k, (w[k] / total) * 100])) as Record<Component, number>;
}

const FIELD_FIT: Record<string, { industries: string[]; slugs?: string[] }> = {
  Computing: { industries: ["Technology", "Data and analytics", "Product management"], slugs: ["ml-engineer", "ai-automation", "game-designer", "ux-designer", "business-analyst", "technical-writer"] },
  "Business or finance": { industries: ["Business", "Finance", "Management", "Marketing", "Consulting", "Supply chain", "Human resources", "Operations", "Entrepreneurship", "Product management"], slugs: ["data-analyst", "health-manager", "pr-specialist", "sustainability-consultant"] },
  Engineering: { industries: ["Engineering", "Technology", "Data and analytics", "Skilled professions"], slugs: ["ml-engineer", "renewable-technician", "industrial-designer", "project-manager", "logistics-analyst", "sustainability-consultant", "technical-writer", "product-manager", "ai-automation"] },
  Health: { industries: ["Healthcare", "Psychology"], slugs: ["research-scientist", "special-educator"] },
  "Science or maths": { industries: ["Research", "Data and analytics", "Education"], slugs: ["actuary", "lab-technologist", "ml-engineer", "financial-analyst", "sustainability-consultant", "software-developer", "technical-writer"] },
  "Art or design": { industries: ["Design", "Creative industries", "Media"], slugs: ["digital-marketer", "content-strategist", "carpenter"] },
  "Humanities or social science": { industries: ["Psychology", "Government", "Media", "Communications", "Human resources", "Education", "Marketing"], slugs: ["ux-researcher", "paralegal", "customer-success", "event-planner"] },
  Law: { industries: ["Law and policy", "Government"], slugs: ["procurement-specialist", "hr-specialist", "accountant"] },
  Education: { industries: ["Education", "Human resources", "Psychology"], slugs: ["technical-writer", "content-strategist", "customer-success"] },
  "A trade": { industries: ["Skilled professions"], slugs: ["renewable-technician", "operations-manager", "project-manager", "it-support"] },
  "Media or communication": { industries: ["Media", "Communications", "Marketing", "Creative industries"], slugs: ["customer-success", "event-planner", "ux-researcher", "sales-executive"] },
  "No particular field": { industries: [] },
};
export const fieldFits = (field: string | undefined, c: { industry: string; slug: string }) => { const f = field ? FIELD_FIT[field] : undefined; return !!f && (f.industries.includes(c.industry) || !!f.slugs?.includes(c.slug)); };

/** Skills transfer partly within a group: someone with SQL is part of the way to pipelines. */
export function skillCoverage(have: string[] | undefined, c: LocalCareer) {
  const set = new Set(have ?? []);
  const groups = new Set([...set].map((s) => SKILL_BY_ID[s]?.group));
  let got = 0, total = 0, gapHours = 0;
  const has: string[] = [], gaps: { id: string; level: number; hours: number; partial: boolean }[] = [];
  for (const { id, level } of c.skills) {
    total += level;
    if (set.has(id)) { got += level; has.push(id); continue; }
    const partial = groups.has(SKILL_BY_ID[id].group);
    if (partial) got += level * 0.3;
    const hours = Math.round(SKILL_BY_ID[id].hours * (level === 3 ? 1 : level === 2 ? 0.7 : 0.4) * (partial ? 0.75 : 1));
    gapHours += hours; gaps.push({ id, level, hours, partial });
  }
  return { ratio: total ? got / total : 0, has, gaps: gaps.sort((a, b) => b.level - a.level), gapHours };
}

/** Months to be a credible applicant, for this person. */
export function monthsToReady(p: Profile, c: LocalCareer): { low: number; high: number } {
  const { ratio, gapHours } = skillCoverage(p.facts.skills, c);
  const hpw = p.facts.hoursPerWeek ?? 6;
  const byHours = gapHours / (hpw * 4.33);
  const user = p.facts.education ?? c.edu.usual;
  const needsStudy = c.edu.gated && (user < c.edu.floor || (c.edu.floor >= 3 && !fieldFits(p.facts.field, c)));
  let low = c.months[0] * (1 - 0.6 * ratio), high = c.months[1] * (1 - 0.4 * ratio);
  if (needsStudy) { low = c.months[0]; high = c.months[1]; } else { low = Math.max(low, byHours * 0.6); high = Math.max(low * 1.4, Math.min(high, Math.max(byHours * 1.3, low * 1.4))); }
  if (!needsStudy && user < c.edu.floor) { const years = c.edu.floor - user; low += years * 9; high += years * 18; }
  return { low: Math.max(1, Math.round(low)), high: Math.max(2, Math.round(high)) };
}

const pearson = (a: number[], b: number[]) => {
  const ma = a.reduce((x, y) => x + y, 0) / a.length, mb = b.reduce((x, y) => x + y, 0) / b.length;
  let n = 0, da = 0, db = 0; a.forEach((v, i) => { n += (v - ma) * (b[i] - mb); da += (v - ma) ** 2; db += (b[i] - mb) ** 2; });
  return da && db ? n / Math.sqrt(da * db) : 0;
};
const avgConf = (s: Score[]) => s.reduce((a, b) => a + b.confidence, 0) / s.length;
const quoteAll = (s: Score, n = 2): Evidence[] => [...s.evidence].filter((e) => e.value >= 0.6).sort((a, b) => b.weight * b.value - a.weight * a.value).slice(0, n);

interface Prepared { dir: ReturnType<typeof directions>; abl: ReturnType<typeof abilities>; sty: ReturnType<typeof styles>; avo: ReturnType<typeof frictions>; weights: Record<Component, number> }
export const prepare = (p: Profile): Prepared => ({ dir: directions(p), abl: abilities(p), sty: styles(p), avo: frictions(p), weights: componentWeights(p.priorities, p.facts.aiConcern) });

export function matchCareer(p: Profile, c: LocalCareer, pre = prepare(p)): Match {
  const f = p.facts, pack = COUNTRY_PACKS[c.country];
  const parts = {} as Record<Component, ComponentScore>;
  const conf = {} as Record<Component, number>;
  const flags: Match["flags"] = [];
  const reasons: Match["reasons"] = [];
  const put = (k: Component, score: number, confidence: number, note: string) => { parts[k] = { score: Math.round(clamp(score, 3, 99)), weight: pre.weights[k], note }; conf[k] = confidence; };

  /* interests: shape of the pull, plus strength where the career needs it */
  {
    const u = DIRECTIONS.map((d) => pre.dir[d].value), v = DIRECTIONS.map((d) => c.dir[d]);
    const w = v.map((x) => x ** 2.2), sw = w.reduce((a, b) => a + b, 0);
    const raw = u.reduce((s, x, i) => s + x * w[i], 0) / sw;
    const cf = Math.min(1, avgConf([...Object.values(pre.dir)].sort((a, b) => b.confidence - a.confidence).slice(0, 4)) / 0.55);
    const score = 50 + cf * (30 * pearson(u, v) + 62 * (raw - 0.48));
    const top = DIRECTIONS.map((d) => ({ d, x: pre.dir[d].value * pre.dir[d].confidence * c.dir[d] })).filter(({ d }) => pre.dir[d].value > 0.58 && c.dir[d] > 0.6).sort((a, b) => b.x - a.x);
    put("interest", score, cf, top.length ? `You lean towards ${top.slice(0, 2).map((t) => LABELS.dir[t.d][1]).join(" and ")}, which is much of this job.` : "Little of what pulls you shows up in this job.");
    for (const { d } of top.slice(0, 2)) reasons.push({ text: `This work is heavy on ${LABELS.dir[d][1]}, and so are your answers.`, evidence: quoteAll(pre.dir[d]) });
  }
  /* strengths: falling short of a demand costs more than exceeding it helps */
  {
    let s = 0, sw = 0; const good: { a: (typeof ABILITIES)[number]; x: number }[] = []; let weak: { a: (typeof ABILITIES)[number]; gap: number } | undefined;
    for (const a of ABILITIES) {
      const need = c.abl[a], have = pre.abl[a].value, w = need ** 2; sw += w;
      s += w * clamp(0.55 + (have - need * 0.62) * 0.95, 0.05, 1);
      if (need > 0.6 && have > 0.6) good.push({ a, x: need * have * pre.abl[a].confidence });
      if (need > 0.65 && have < 0.42 && pre.abl[a].confidence > 0.2 && (!weak || need - have > weak.gap)) weak = { a, gap: need - have };
    }
    good.sort((a, b) => b.x - a.x);
    const cf = Math.min(1, avgConf([...Object.values(pre.abl)].sort((a, b) => b.confidence - a.confidence).slice(0, 4)) / 0.5);
    put("strengths", 52 + ((s / sw) * 100 - 52) * (0.45 + 0.55 * cf), cf, good.length ? `It leans on ${good.slice(0, 2).map((g) => LABELS.abl[g.a].toLowerCase()).join(" and ")}, which people already trust you with.` : "It asks for strengths you have not told us about yet.");
    if (good[0]) reasons.push({ text: `${LABELS.abl[good[0].a]} matters a lot here, and it is something people come to you for.`, evidence: quoteAll(pre.abl[good[0].a]) });
    if (weak) flags.push({ kind: "caution", text: `This job leans on ${LABELS.abl[weak.a].toLowerCase()}, which your answers put low.` });
  }
  /* working style, and whether the job delivers what you said you value */
  {
    let miss = 0, sw = 0; let best: { s: (typeof STYLES)[number]; x: number } | undefined, worst: { s: (typeof STYLES)[number]; x: number } | undefined;
    for (const s of STYLES) {
      const strong = 0.35 + Math.abs(c.sty[s] - 0.5) * 1.6, w = strong * (0.25 + pre.sty[s].confidence); const diff = Math.abs(pre.sty[s].value - c.sty[s]);
      miss += w * diff; sw += w;
      const sure = pre.sty[s].confidence * strong;
      if (sure > 0.25 && diff < 0.18 && (!best || sure > best.x)) best = { s, x: sure };
      if (sure > 0.25 && diff > 0.42 && (!worst || sure * diff > worst.x)) worst = { s, x: sure * diff };
    }
    const style = 100 - (miss / sw) * 165;
    const vals = (["stability", "creativity", "recognition", "impact"] as const).map((k) => ({ k, want: p.priorities[k], gives: c.env[k] }));
    let vs = 0, vw = 0; for (const v of vals) { const w = Math.max(0.05, (v.want - 40) / 60); vs += w * v.gives; vw += w; }
    const values = 18 + (vs / vw) * 88;
    put("personality", 0.5 * style + 0.5 * values, p.prioritiesStated ? 0.8 : 0.35, worst ? `The day runs closer to “${LABELS.sty[worst.s][c.sty[worst.s] > 0.5 ? 1 : 0].toLowerCase()}” than you usually choose.` : best ? `The working style suits you: ${LABELS.sty[best.s][c.sty[best.s] > 0.5 ? 1 : 0].toLowerCase()}.` : "No strong pull either way on working style.");
    const hero = vals.filter((v) => v.want >= 68 && v.gives >= 0.75).sort((a, b) => b.want * b.gives - a.want * a.gives)[0];
    if (hero) reasons.push({ text: `You put ${LABELS.pri[hero.k].toLowerCase()} high, and this career tends to deliver it.`, evidence: [] });
    if (worst) flags.push({ kind: "caution", text: `Expect a day that is more “${LABELS.sty[worst.s][c.sty[worst.s] > 0.5 ? 1 : 0].toLowerCase()}” than your answers suggest you like.` });
  }
  /* skills */
  const cover = skillCoverage(f.skills, c);
  put("skills", f.skills ? 18 + cover.ratio * 88 : 45, f.skills ? 0.9 : 0.1, cover.has.length ? `You already have ${cover.has.slice(0, 3).map((s) => SKILL_BY_ID[s].name).join(", ")}.` : f.skills ? "Most of the core skills would be new to you." : "Tell us your skills to sharpen this.");
  if (cover.has.length) reasons.push({ text: `You would not start from zero: ${cover.has.slice(0, 3).map((s) => SKILL_BY_ID[s].name).join(", ")} carry straight over.`, evidence: [] });
  /* money: relative to other careers in the same country, never across countries */
  {
    const lvl = c.localPayLevel, basis = c.payLevelBasis === "figure" ? "" : " (our estimate)";
    let s = 34 + lvl * 11, cf = 0.25, note = `Pay sits at level ${lvl} of 5 ${pack.inName}${basis}.`;
    if (f.targetIncome !== undefined) {
      const gap = f.targetIncome + 2 - lvl; s = gap <= 0 ? 88 + Math.min(10, -gap * 4) : 88 - gap * 27; cf = 0.85;
      note = gap <= 0 ? `Pay here can reach what you want ${pack.inName}${basis}.` : `Your long-term income goal is above what this usually pays ${pack.inName}${basis}.`;
      if (gap >= 2) flags.push({ kind: "conflict", text: `Your income goal is well above what this path usually pays ${pack.inName}.` });
    }
    if (f.startIncome !== undefined) { const gap = f.startIncome + 1 - Math.max(1, lvl - 1); if (gap > 0) { s -= gap * (f.dependants === "many" ? 13 : 8); if (gap >= 1 && f.dependants === "many") flags.push({ kind: "caution", text: "Starting pay may be tight with people relying on you." }); } }
    put("financial", s, cf, note);
    if (f.targetIncome !== undefined && f.targetIncome >= 2 && lvl >= f.targetIncome + 2) reasons.push({ text: `It can realistically reach the income you are aiming for ${pack.inName}.`, evidence: [] });
  }
  /* life around work */
  {
    const t = p.priorities.flexibility / 100, st = p.priorities.stability / 100;
    let s = 100 * ((0.5 + t) * c.env.flexibility + 0.9 * c.env.balance + 0.35 * c.env.calm + (0.15 + 0.5 * st) * c.env.stability) / (0.5 + t + 0.9 + 0.35 + 0.15 + 0.5 * st);
    let note = c.env.balance >= 0.65 ? "Hours are usually manageable, with room for a life." : c.env.balance <= 0.4 ? "This one tends to spill into evenings or weekends." : "Balance depends a lot on the employer.";
    if (f.remote === "remote") { s = 0.45 * s + 55 * c.env.remote; if (c.env.remote < 0.45) { flags.push({ kind: "conflict", text: "You want to work fully remotely. This job mostly cannot be done that way." }); note = "Mostly done in person, which clashes with working remotely."; } }
    else if (f.remote === "hybrid") s = 0.75 * s + 25 * c.env.remote;
    if (f.hoursShape === "fixed" && (c.friction.shifts ?? 0) >= 2) { s -= 16; note = "Shifts and irregular hours are part of it, and you want regular ones."; }
    if (f.hoursShape === "flexible") s += (c.env.flexibility - 0.5) * 20;
    put("lifestyle", s, f.remote ? 0.8 : 0.35, note);
  }
  /* education */
  {
    const have = f.education, fits = fieldFits(f.field, c); let s = 60, cf = 0.15, note = c.edu.text;
    if (have !== undefined) {
      cf = 0.9; const short = c.edu.floor - have;
      if (short > 0) { s = 62 - short * 17 - (f.study === "none" ? 24 : f.study === "short" ? 12 : -10); note = `You would need more formal study: ${c.edu.text}`; if (f.study === "none") flags.push({ kind: "conflict", text: "You ruled out more study, and this path usually needs it." }); }
      else if (c.edu.gated && c.edu.floor >= 3 && !fits) { s = f.study === "degree" ? 54 : f.study === "short" ? 32 : 18; note = `Your level is high enough, but this needs its own qualification. ${c.edu.text}`; if (f.study !== "degree") flags.push({ kind: "conflict", text: `This needs a specific qualification you do not have yet${f.study === "none" ? ", and you ruled out more study" : ""}.` }); }
      else if (c.edu.gated && !fits) { s = f.study === "none" ? 50 : 70; note = c.edu.text; }
      else { s = fits ? 95 : have >= c.edu.usual ? 76 : 66; note = fits ? "Your education already points here." : `Open to you without starting over. ${c.edu.text}`; }
    }
    put("education", s, cf, note);
    if (fits && s >= 90) reasons.push({ text: `Your background in ${f.field!.toLowerCase()} already counts here.`, evidence: [] });
  }
  /* growth */
  {
    const us = c.country === "US" ? c.usOutlook : undefined; const adj = us ? clamp((us.growth - 3.5) / 20, -0.2, 0.2) : 0;
    put("growth", 22 + clamp(c.env.growth + adj) * 80, 0.6, us ? `${us.title}: employment projected to change ${us.growth}% from 2025 to 2035 (BLS).` : `The usual ladder: ${c.path.slice(1).join(", then ").toLowerCase()}. Our judgement, not a statistic.`);
  }
  /* limits */
  {
    let s = 92; const hits: string[] = []; let sure = 0.3;
    for (const a of FRICTIONS) {
      const dislike = pre.avo[a], level = c.friction[a] ?? 0; if (dislike.confidence > 0) sure = 0.85;
      if (!level || dislike.value < 0.45) continue;
      const cost = (dislike.value - 0.3) * level * 24; s -= cost;
      if (level >= 2 && dislike.value > 0.55) { hits.push(LABELS.avo[a]); flags.push({ kind: level === 3 ? "conflict" : "caution", text: `You would rather avoid ${LABELS.avo[a]}. It is ${level === 3 ? "central to" : "a regular part of"} this job.` }); }
    }
    if (f.keepField === "leave" && fieldFits(f.field, c)) { s -= 34; flags.push({ kind: "caution", text: "This keeps you in the field you said you want to leave." }); }
    if (f.keepField === "keep" && fieldFits(f.field, c)) s += 6;
    if (f.startup === "yes" && (c.slug === "founder" || c.env.flexibility > 0.6)) s += 5;
    if (f.startup === "no" && c.slug === "founder") { s -= 55; flags.push({ kind: "conflict", text: "You said running your own business is not for you." }); }
    if (f.relocate === "no" && c.env.remote < 0.4 && ["renewable-technician", "aircraft-mechanic", "policy-analyst", "management-consultant"].includes(c.slug)) { s -= 18; flags.push({ kind: "caution", text: "Openings cluster in certain places, and you would rather not move." }); }
    put("constraints", s, sure, hits.length ? `Contains things you want to avoid: ${hits.join(", ")}.` : "Nothing here that you told us you want to avoid.");
  }
  /* time to get ready */
  {
    const m = monthsToReady(p, c), run = f.runwayMonths; let s = 96 - Math.min(75, m.low * 2.1); let note = `Roughly ${m.low} to ${m.high} months to be a credible applicant at your pace (estimate).`;
    const paidTraining = ["electrician", "hvac-technician", "carpenter", "chef", "aircraft-mechanic", "accountant", "actuary"].includes(c.slug);
    if (paidTraining && m.low > 3) { s = Math.max(s, 72); note = `Usually learned in a paid trainee post. Fully qualified in roughly ${m.low} to ${m.high} months (estimate).`; }
    if (!paidTraining && run !== undefined && m.low > run) { s -= 22; note += " That is longer than you said you can wait."; flags.push({ kind: "caution", text: `It would take about ${m.low} months or more, and you need the new path to pay within ${run}.` }); }
    if (f.budget !== undefined && f.budget <= 1 && c.edu.gated && c.edu.floor >= 4 && !fieldFits(f.field, c)) { s -= 12; flags.push({ kind: "caution", text: "Tuition is likely, and your course budget is small. Look at funded and earn-while-you-learn routes." }); }
    put("learning", s, f.hoursPerWeek ? 0.8 : 0.3, note);
  }
  /* against AI: the first job matters most to someone starting out */
  {
    const o = aiOutlook(c), fresh = f.stage === "experienced" ? 0.2 : f.stage === "early" ? 0.4 : 0.55, s = o.start * fresh + o.later * (1 - fresh);
    put("future", s, 0.6, `${o.startBand === o.laterBand ? `${BANDS[o.laterBand].label} at every level` : `First jobs are ${BANDS[o.startBand].short}, experienced ones ${BANDS[o.laterBand].short}`}. Our estimate.`);
    if (f.aiConcern === "high" && o.laterBand === "strong") reasons.push({ text: `It holds up well against AI, mostly through ${PROTECTIONS[o.top[0]][0].toLowerCase()}.`, evidence: [] });
    if (f.aiConcern === "high" && s < 38) flags.push({ kind: "conflict", text: "You want work AI cannot easily take over, and much of this job is already being automated." });
    else if (o.startBand === "pressure" && fresh > 0.3 && f.aiConcern !== "low") flags.push({ kind: "caution", text: "First jobs here are under pressure from AI. Going in with more than the basics matters." });
  }

  let score = COMPONENTS.reduce((s, k) => s + (parts[k].score * parts[k].weight) / 100, 0);
  // A clash with a stated limit should cost more than its share of an average.
  score -= Math.min(16, flags.filter((x) => x.kind === "conflict").length * 5.5);
  const confidence = COMPONENTS.reduce((s, k) => s + (conf[k] * parts[k].weight) / 100, 0);
  const half = 2.5 + 13 * (1 - confidence);
  const r = Math.round(clamp(score, 4, 97));
  return { slug: c.slug, score: r, low: Math.round(clamp(r - half, 1, 99)), high: Math.round(clamp(r + half, 1, 99)), parts, flags: flags.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "conflict" ? -1 : 1)), reasons };
}

export function matchAll(p: Profile, careers: LocalCareer[]): Match[] {
  const pre = prepare(p);
  return careers.map((c) => matchCareer(p, c, pre)).sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));
}

export const BADGES: Record<BadgeId, { label: string; why: string }> = {
  overall: { label: "Best overall match", why: "Highest total across everything you told us" },
  earning: { label: "Highest earning potential", why: "Strongest pay level among your good matches" },
  passion: { label: "Closest to what you love", why: "Strongest on interests among your good matches" },
  balance: { label: "Best for life outside work", why: "Strongest on hours and flexibility among your good matches" },
  transition: { label: "Most realistic move", why: "Shortest, cheapest step from where you are" },
  future: { label: "Holds up best against AI", why: "Strongest against automation among your good matches" },
  unexpected: { label: "One you may not have considered", why: "A good fit outside your field and your other matches" },
};

/** Picks 6 to 8 careers. Categories compete inside the person's own good matches, so nothing here is preset. */
export function recommend(p: Profile, careers: LocalCareer[], matches = matchAll(p, careers)): Recommendation[] {
  const by = new Map(careers.map((c) => [c.slug, c]));
  const best = matches[0]; if (!best) return [];
  const pool = matches.filter((m) => m.score >= best.score - 15).slice(0, 22);
  while (pool.length < 10 && pool.length < matches.length) pool.push(matches[pool.length]);
  const out = new Map<string, Recommendation>();
  const add = (m: Match, b?: BadgeId) => { const r = out.get(m.slug); if (r) { if (b && !r.badges.includes(b)) r.badges.push(b); } else out.set(m.slug, { match: m, badges: b ? [b] : [] }); };
  add(best, "overall");
  const metric: Record<Exclude<BadgeId, "overall" | "unexpected">, (m: Match) => number> = {
    earning: (m) => by.get(m.slug)!.localPayLevel * 20 + (by.get(m.slug)!.localPay && by.get(m.slug)!.payLevelBasis === "figure" ? Math.log10(by.get(m.slug)!.localPay!.mid) * 6 : 0) + m.score * 0.35,
    passion: (m) => m.parts.interest.score + m.score * 0.25, balance: (m) => m.parts.lifestyle.score + m.score * 0.25,
    future: (m) => m.parts.future.score + m.score * 0.35,
    transition: (m) => m.parts.education.score * 0.9 + m.parts.learning.score * 1.1 + m.parts.skills.score * 0.7 + m.score * 0.4,
  };
  const weight = componentWeights(p.priorities, p.facts.aiConcern);
  const order = (["earning", "passion", "balance", "transition", "future"] as const).slice().sort((a, b) => {
    const k = { earning: "financial", passion: "interest", balance: "lifestyle", transition: "learning", future: "future" } as const; return weight[k[b]] / BASE_WEIGHTS[k[b]] - weight[k[a]] / BASE_WEIGHTS[k[a]];
  });
  for (const b of order) {
    const clean = pool.filter((m) => !m.flags.some((f) => f.kind === "conflict"));
    const ranked = (clean.length >= 4 ? clean : pool).slice().sort((x, y) => metric[b](y) - metric[b](x)); const winner = ranked[0];
    // If something already shown truly wins, it earns the badge. Otherwise the category adds a new career.
    if (winner) add(winner, b);
  }
  const shown = () => new Set([...out.keys()].map((s) => by.get(s)!.industry));
  const wide = matches.filter((m) => m.score >= best.score - 22 && !out.has(m.slug) && !m.flags.some((f) => f.kind === "conflict"));
  const odd = wide.filter((m) => !shown().has(by.get(m.slug)!.industry) && !fieldFits(p.facts.field, by.get(m.slug)!)).sort((a, b) => b.parts.interest.score + b.parts.strengths.score - a.parts.interest.score - a.parts.strengths.score)[0];
  if (odd) add(odd, "unexpected");
  for (const m of matches) {
    if (out.size >= 7) break;
    const ind = by.get(m.slug)!.industry; const same = [...out.keys()].filter((s) => by.get(s)!.industry === ind).length;
    if (!out.has(m.slug) && same < 3 && !m.flags.some((f) => f.kind === "conflict")) add(m);
  }
  return [...out.values()].sort((a, b) => b.match.score - a.match.score);
}

export const careerBearing = (c: { dir: LocalCareer["dir"] }) => bearing(c.dir);
export const userBearing = (p: Profile) => bearing(Object.fromEntries(DIRECTIONS.map((d) => [d, dimScore(p, `dir.${d}` as Dim).value])) as LocalCareer["dir"]);
