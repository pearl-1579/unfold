import type { Answer, Facts } from "../src/core/types";
import { localise } from "../src/data/countries";
import { CAREERS } from "../src/data/careers";
import { nextStep } from "../src/core/assess";
import { buildProfile } from "../src/core/profile";
export interface Persona { picks: Record<string, string[]>; facts: Facts }
export const PERSONAS: Record<string, Persona> = {
  analystIN: { picks: { saturday: ["numbers", "rabbit"], "asked-for": ["calc", "catch", "fix"], drained: ["sell", "stage", "nights"], "unclear-brief": ["break"], "two-offers": ["money"], rank: ["money", "stability", "growth", "flexibility"], "deep-tech": ["pattern"], "deep-science": ["policy"] }, facts: { country: "IN", stage: "student", education: 4, field: "Computing", startIncome: 1, targetIncome: 3, dependants: "some", runwayMonths: 12, hoursPerWeek: 12, budget: 1, study: "short", remote: "hybrid", hoursShape: "fixed", relocate: "country", startup: "no", skills: ["sql", "spreadsheets", "python"] } },
  carerGB: { picks: { saturday: ["friend", "gather"], "asked-for": ["calm", "word"], drained: ["code", "maths", "sell"], "unclear-brief": ["ask"], "two-offers": ["love"], rank: ["impact", "passion", "stability", "flexibility"], "deep-people": ["listen"], "best-day": ["person"], credit: ["kind"] }, facts: { country: "GB", stage: "switching", education: 4, field: "Humanities or social science", startIncome: 0, targetIncome: 1, dependants: "none", runwayMonths: 30, hoursPerWeek: 6, budget: 1, study: "degree", remote: "any", hoursShape: "fixed", relocate: "no", startup: "no", skills: ["listening", "writing"] } },
  handsCA: { picks: { saturday: ["hands", "tinker"], "asked-for": ["fix", "catch"], drained: ["chair", "meet", "write"], "unclear-brief": ["break"], "two-offers": ["money-now"], rank: ["stability", "money", "growth", "flexibility"], "deep-hands": ["wire"], "deep-tech": ["code"] }, facts: { country: "CA", stage: "school", education: 1, field: "No particular field", startIncome: 0, targetIncome: 2, dependants: "none", runwayMonths: 3, hoursPerWeek: 12, budget: 0, study: "none", remote: "any", hoursShape: "fixed", relocate: "country", startup: "maybe", skills: [] } },
  makerUS: { picks: { saturday: ["create", "friend"], "asked-for": ["look", "word"], drained: ["maths", "same", "code"], "unclear-brief": ["explore"], "two-offers": ["love-if"], rank: ["creativity", "flexibility", "passion", "recognition"], "deep-create": ["screen"], credit: ["beauty"], "best-day": ["flow"] }, facts: { country: "US", stage: "early", education: 4, field: "Art or design", startIncome: 1, targetIncome: 1, dependants: "none", runwayMonths: 12, hoursPerWeek: 6, budget: 1, study: "short", remote: "remote", hoursShape: "flexible", relocate: "no", startup: "maybe", skills: ["figma", "visual-design"] } },
};
export function run(p: Persona) {
  const careers = localise(CAREERS, p.facts.country); const answers: Answer[] = []; const reasons: string[] = [];
  for (let i = 0; i < 30; i++) {
    const s = nextStep(answers, careers); if (s.done) break; const q = s.question!; reasons.push(q.id);
    if (q.kind === "facts") answers.push({ questionId: q.id, facts: Object.fromEntries(q.rows!.map((r) => [r.key, p.facts[r.key]])) as Facts });
    else if (q.kind === "skills") answers.push({ questionId: q.id, facts: { skills: p.facts.skills } });
    else if (q.kind === "text") answers.push({ questionId: q.id, skipped: true });
    else answers.push(p.picks[q.id] ? { questionId: q.id, optionIds: p.picks[q.id] } : { questionId: q.id, optionIds: [q.options![1].id] });
  }
  return { answers, order: reasons, careers, profile: buildProfile({ answers, extra: [], facts: {}, priorities: {} }) };
}
