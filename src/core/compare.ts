import type { LocalCareer } from "../data/countries";
import { COUNTRY_PACKS, money } from "../data/countries";
import { SKILL_BY_ID } from "../data/skills";
import { aiOutlook, BANDS } from "../data/ai-outlook";
import type { Match, Priority, Profile } from "./types";
import { monthsToReady, skillCoverage } from "./match";

export interface CompareRow { id: string; label: string; values: { text: string; bar?: number }[]; best: number[]; matters: number; basis: "yours" | "judgement" | "source" }
/** `better` marks the winner; `matters` orders rows by the person's own priorities. */
export function compareCareers(p: Profile, items: { c: LocalCareer; m: Match }[]): CompareRow[] {
  const w = (...k: Priority[]) => Math.max(...k.map((x) => p.priorities[x]));
  const row = (id: string, label: string, matters: number, basis: CompareRow["basis"], score: (i: (typeof items)[0]) => number, text: (i: (typeof items)[0]) => string, bar = true): CompareRow => {
    const s = items.map(score), max = Math.max(...s), tied = s.every((x) => Math.abs(x - max) < 0.04);
    return { id, label, matters, basis, values: items.map((i, n) => ({ text: text(i), bar: bar ? s[n] : undefined })), best: tied ? [] : s.flatMap((x, n) => (max - x < 0.04 ? [n] : [])) };
  };
  const word = (x: number, a = ["Low", "Fair", "Good", "High", "Very high"]) => a[Math.min(4, Math.floor(x * 5))];
  const ready = (i: (typeof items)[0]) => monthsToReady(p, i.c);
  const rows = [
    row("fit", "Your match", 200, "yours", (i) => i.m.score / 100, (i) => `${i.m.score}, likely ${i.m.low} to ${i.m.high}`),
    row("pay", "Pay", w("money"), items.every((i) => i.c.payLevelBasis === "figure") ? "source" : "judgement", (i) => i.c.localPayLevel / 5, (i) => (i.c.localPay ? money(i.c.localPay.mid, COUNTRY_PACKS[i.c.country]) : `Level ${i.c.localPayLevel} of 5, our estimate`)),
    row("stability", "Job security", w("stability"), "judgement", (i) => i.c.env.stability, (i) => word(i.c.env.stability)),
    row("growth", "Career growth", w("growth"), "judgement", (i) => i.c.env.growth, (i) => word(i.c.env.growth)),
    row("balance", "Work-life balance", w("flexibility") + 2, "judgement", (i) => i.c.env.balance, (i) => word(i.c.env.balance)),
    row("flex", "Flexible hours", w("flexibility"), "judgement", (i) => i.c.env.flexibility, (i) => word(i.c.env.flexibility)),
    row("remote", "Remote work", p.facts.remote === "remote" ? 98 : p.facts.remote === "hybrid" ? 70 : 30, "judgement", (i) => i.c.env.remote, (i) => word(i.c.env.remote, ["Rare", "Occasional", "Partly", "Common", "Very common"])),
    row("calm", "Calm (less stress)", w("flexibility", "stability") - 5, "judgement", (i) => i.c.env.calm, (i) => word(i.c.env.calm, ["Very stressful", "Stressful", "Mixed", "Fairly calm", "Calm"])),
    row("ai", "Holding up against AI", p.facts.aiConcern === "high" ? 97 : p.facts.aiConcern === "low" ? 28 : 64, "judgement", (i) => aiOutlook(i.c).later / 100, (i) => { const o = aiOutlook(i.c); return o.startBand === o.laterBand ? BANDS[o.laterBand].label : `${BANDS[o.laterBand].label}; first jobs ${BANDS[o.startBand].short}`; }),
    row("create", "Creative freedom", w("creativity"), "judgement", (i) => i.c.env.creativity, (i) => word(i.c.env.creativity)),
    row("impact", "Social impact", w("impact"), "judgement", (i) => i.c.env.impact, (i) => word(i.c.env.impact)),
    row("entry", "Ease of getting in", 60, "judgement", (i) => 1 - (i.c.difficulty - 1) / 4, (i) => ["Easy to start", "Fairly easy", "Moderate", "Hard", "Very hard"][i.c.difficulty - 1]),
    row("edu", "Education", 58, "yours", (i) => i.m.parts.education.score / 100, (i) => `${i.c.localEduLabel}${i.c.edu.gated ? ", required" : ", usual"}`),
    row("skills", "Skills you have", 56, "yours", (i) => skillCoverage(p.facts.skills, i.c).ratio, (i) => { const s = skillCoverage(p.facts.skills, i.c); return s.has.length ? `${s.has.length} of ${i.c.skills.length}: ${s.has.slice(0, 2).map((x) => SKILL_BY_ID[x].name).join(", ")}` : `0 of ${i.c.skills.length}`; }),
    row("time", "Time to be ready", (p.facts.runwayMonths ?? 30) <= 12 ? 90 : 55, "yours", (i) => 1 / (1 + ready(i).low / 12), (i) => `${ready(i).low} to ${ready(i).high} months`),
  ];
  return rows.sort((a, b) => b.matters - a.matters);
}
export function verdict(p: Profile, items: { c: LocalCareer; m: Match }[], rows: CompareRow[]): string {
  const s = [...items].sort((a, b) => b.m.score - a.m.score); if (s.length < 2) return "Add a second career to compare.";
  const i = items.indexOf(s[0]), wins = rows.filter((r) => r.id !== "fit" && r.matters >= 55 && r.best.length === 1 && r.best[0] === i).map((r) => r.label.toLowerCase());
  const j = items.indexOf(s[1]), other = rows.filter((r) => r.id !== "fit" && r.best.length === 1 && r.best[0] === j).map((r) => r.label.toLowerCase());
  const gap = s[0].m.score - s[1].m.score;
  return `${gap <= 3 ? `Too close to call. ${s[0].c.title} edges it` : `${s[0].c.title} suits your priorities better`}${wins.length ? `, mostly on ${wins.slice(0, 2).join(" and ")}` : ""}.${other.length ? ` ${s[1].c.title} wins on ${other.slice(0, 2).join(" and ")}.` : ""}`;
}
