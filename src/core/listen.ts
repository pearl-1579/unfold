import type { Career, Country, Dim, Evidence, Facts, Friction, Stage, Weights } from "./types";
import { SKILLS } from "../data/skills";

/** The built-in reader. It only claims what the words support, and always keeps the sentence it read it in. */
type Rule = [RegExp, [Dim, number, number][]];
const RULES: Rule[] = [
  [/\b(research|curious|figur(e|ing) out why|investigat|experiment|science|read(ing)? about|deep dive|understand why)\w*/i, [["dir.investigate", 0.88, 0.8]]],
  [/\b(numbers?|data|statistic|analys|spreadsheet|maths?|budget(ing)?|patterns?)\w*/i, [["dir.analyse", 0.88, 0.8], ["abl.numeracy", 0.75, 0.4]]],
  [/\b(cod(e|ing)|program(ming|med)?|software|website|apps?|robot|arduino|comput|automat|tech(nology)?)\w*/i, [["dir.build", 0.88, 0.8], ["abl.systems", 0.7, 0.3]]],
  [/\b(repair|fix(ed|ing)? (the|a|my|cars?|bikes?)|woodwork|cook|bak(e|ing)|garden|with my hands|hands-on|built|workshop|mechanic)\w*/i, [["dir.make", 0.85, 0.8]]],
  [/\b(organi[sz]|planned|planning|logistics|schedul|tidy|coordinat|system for|on time)\w*/i, [["dir.organise", 0.88, 0.8], ["sty.structure", 0.7, 0.3]]],
  [/\b(led|lead(ing|er)?|managed|captain|in charge|persuad|negotiat|pitch|sold|sales|convinc|entrepreneur|started (a|my) (business|company|club))\w*/i, [["dir.lead", 0.88, 0.8], ["abl.leadership", 0.8, 0.5]]],
  [/\b(help(ed|ing)?|taught|teach|tutor|mentor|car(ed|ing) for|volunteer|support(ed|ing)?|listen(ed|ing)?|patients?|kids|children)\b/i, [["dir.support", 0.88, 0.8], ["abl.people", 0.75, 0.4]]],
  [/\b(design|draw|paint|writ(e|ing|ten)|wrote|music|photograph|film|video|creativ|story|stories|art|edit(ed|ing))\w*/i, [["dir.create", 0.88, 0.8]]],
  [/\b(writ(e|ing)|wrote|essay|articles?|explain(ed|ing)?|languages?)\b/i, [["abl.language", 0.82, 0.6]]],
  [/\b(design|draw|photograph|colou?r|layout|visual)\w*/i, [["abl.visual", 0.82, 0.6]]],
  [/\b(detail|careful|accura|mistakes?|check(ed|ing)? (every|twice)|precis)\w*/i, [["abl.precision", 0.85, 0.7]]],
  [/\b(strateg|long[- ]term|big picture|plan(ned)? ahead)\w*/i, [["abl.strategy", 0.85, 0.7]]],
  [/\b(on my own|alone|independent(ly)?|by myself|quiet)\b/i, [["sty.autonomy", 0.85, 0.6], ["sty.social", 0.25, 0.5]]],
  [/\b(my team|with people|together|as a team|teamwork|meeting (new )?people)\b/i, [["sty.social", 0.8, 0.6]]],
  [/\b(risk|leap|quit my job|start(ed)? from (zero|scratch)|gamble)\w*/i, [["sty.risk", 0.8, 0.6]]],
  [/\b(secure|security|stable|stability|safe job|steady)\b/i, [["sty.risk", 0.2, 0.7]]],
  [/\b(deadline|pressure|fast[- ]paced|busy|rush)\w*/i, [["sty.pace", 0.8, 0.4]]],
];
const DISLIKES: [RegExp, Friction][] = [
  [/cod(e|ing)|program/i, "coding"], [/maths?|numbers|spreadsheets?|statistics/i, "maths"], [/public speaking|present(ing|ations?)|in front of/i, "presenting"], [/sell(ing)?|sales|cold call/i, "selling"],
  [/meetings?/i, "meetings"], [/desk|sitting|office all day|screen all day/i, "desk"], [/night shifts?|nights|weekends|on[- ]call|shifts/i, "shifts"], [/blood|hospitals?|needles|sick people/i, "clinical"],
  [/other people'?s problems|emotional(ly)? (heavy|draining)/i, "emotional"], [/repetitive|routine|same thing|boring tasks/i, "routine"], [/writing (reports|essays|documents)|paperwork/i, "writing"], [/physical|heavy lifting|manual/i, "physical"],
];
const NEG = /\b(hate[sd]?|dislike|don'?t (like|enjoy|want)|do not (like|enjoy|want)|can'?t stand|cannot stand|bored? (by|of)|dread|avoid|tired of|not good at|bad at|sick of|drain(s|ed|ing))\b/i;
const sentences = (t: string) => t.split(/(?<=[.!?\n;])\s+|\bbut\b|\balthough\b|\bhowever\b/i).map((s) => s.trim()).filter(Boolean);
const short = (s: string) => (s.length > 110 ? `${s.slice(0, 107).trimEnd()}...` : s);

export function readText(text: string, ref: string, source: "text" | "conversation" = "text"): { evidence: Evidence[]; facts: Facts } {
  const evidence: Evidence[] = []; const seen = new Set<string>();
  const push = (dim: Dim, value: number, weight: number, quote: string) => { if (seen.has(dim)) return; seen.add(dim); evidence.push({ dim, value, weight, source, ref, quote: short(quote) }); };
  for (const s of sentences(text)) {
    if (NEG.test(s)) { for (const [re, f] of DISLIKES) if (re.test(s)) push(`avo.${f}`, 1, 1.4, s); continue; }
    for (const [re, sig] of RULES) if (re.test(s)) for (const [d, v, w] of sig) push(d, v, w, s);
  }
  return { evidence, facts: readFacts(text) };
}

export function readFacts(t: string): Facts {
  const f: Facts = {}; const s = t.toLowerCase();
  const country: [RegExp, Country][] = [[/\bindia\b|\bmumbai\b|\bdelhi\b|\bbangalore\b|\bbengaluru\b|\bahmedabad\b/, "IN"], [/\bcanada\b|\btoronto\b|\bvancouver\b|\bmontreal\b/, "CA"], [/\bunited states\b|\bu\.?s\.?a\b|\bamerica\b|\bnew york\b/, "US"], [/\bunited kingdom\b|\bu\.?k\b|\bengland\b|\blondon\b|\bscotland\b/, "GB"], [/\baustralia\b|\bsydney\b|\bmelbourne\b/, "AU"]];
  for (const [re, c] of country) if (re.test(s)) f.country = c;
  const stage: [RegExp, Stage][] = [[/\b(in|finish(ing|ed)?) (high )?school\b|\bclass 1[0-2]\b|\b12th\b/, "school"], [/\b(student|at university|in college|my degree|bachelor|undergrad)\b/, "student"], [/\bcareer (break|gap)\b|\bafter (my|having) (kids?|children|baby)\b/, "returning"], [/\b(switch|change) (careers?|jobs?|fields?|industr)/, "switching"], [/\b(1[0-9]|2[0-9]|[6-9]) years\b/, "experienced"]];
  for (const [re, v] of stage) if (re.test(s) && !f.stage) f.stage = v;
  if (/\b(phd|doctorate|mbbs)\b/.test(s)) f.education = 6; else if (/\b(master'?s|mba|m\.?tech|msc)\b/.test(s)) f.education = 5; else if (/\b(bachelor'?s?|b\.?tech|b\.?com|bba|bsc|degree|graduate)\b/.test(s)) f.education = 4; else if (/\bdiploma\b/.test(s)) f.education = 3;
  const field: [RegExp, string][] = [[/computer|software|it degree|b\.?tech in cs|data (science|warehous)/, "Computing"], [/business|commerce|b\.?com|bba|finance|economics|accounting|mba/, "Business or finance"], [/engineering/, "Engineering"], [/nursing|medicine|pharmacy|physio/, "Health"], [/physics|biology|chemistry|maths degree/, "Science or maths"], [/fine art|design degree|graphic design|fashion/, "Art or design"], [/psychology|history|sociology|literature|politic/, "Humanities or social science"], [/\blaw\b|llb/, "Law"], [/b\.?ed\b|education degree/, "Education"], [/journalism|media studies|communications/, "Media or communication"]];
  for (const [re, v] of field) if (re.test(s) && !f.field) f.field = v;
  const h = s.match(/(\d{1,2})\s*(?:hours?|hrs?)\s*(?:a|per|each|every)\s*week/); if (h && +h[1] <= 60) f.hoursPerWeek = +h[1];
  if (/\b(remote(ly)?|work from home|wfh)\b/.test(s) && !/not remote|don'?t want (to work )?remote/.test(s)) f.remote = "remote";
  if (/can(no|')t (relocate|move)|cannot (relocate|move)|not (able|willing) to (relocate|move)|stay (in|near)/.test(s)) f.relocate = "no";
  if (/\b(no|don'?t have( any)?|little|limited|not much) (money|budget|savings)\b|can'?t afford|cannot afford/.test(s)) f.budget = 0;
  if (/no (more|another) (degree|study|school)|without (another|a) degree|don'?t want (another|a) degree/.test(s)) f.study = "none";
  const skills = readSkills(t); if (skills.length) f.skills = skills;
  return f;
}
const ALIAS: Record<string, RegExp> = { spreadsheets: /\bexcel\b|google sheets|spreadsheets?/i, figma: /\bfigma\b/i, sql: /\bsql\b/i, python: /\bpython\b/i, javascript: /\bjavascript\b|\breact\b|\bhtml\b/i, "video-editing": /video edit|premiere|davinci|capcut/i, photography: /\bphotograph/i, accounting: /\bbookkeep|\baccounting\b|\btally\b/i, teaching: /\b(taught|teaching|tutor)/i, "project-planning": /project manag|project plan/i, seo: /\bseo\b/i, "paid-ads": /google ads|facebook ads|meta ads/i, presenting: /\bpresentations?\b/i, copywriting: /\bcopywrit/i, "visual-design": /graphic design|photoshop|illustrator|canva/i, "patient-care": /patient care|care assistant/i, linux: /\blinux\b/i, git: /\bgit(hub)?\b/i, dataviz: /tableau|power ?bi|dashboards?/i, statistics: /\bstatistics\b/i, cloud: /\baws\b|\bazure\b/i, crm: /\bcrm\b|salesforce|hubspot/i, events: /organi[sz]ed (an )?events?/i, recruiting: /\brecruit(ing|ment)\b/i, cad: /autocad|solidworks|\bcad\b/i };
export const readSkills = (t: string) => sentences(t).filter((s) => !NEG.test(s) && !/\b(want|like|love|going|plan|hope|need|if i) (to )?(learn|study)/i.test(s)).flatMap((s) => SKILLS.filter((k) => ALIAS[k.id]?.test(s)).map((k) => k.id)).filter((x, i, a) => a.indexOf(x) === i);
export const learnSkills = (t: string) => SKILLS.filter((k) => ALIAS[k.id]?.test(t) || new RegExp(`\\b${k.name.split(" ")[0]}\\b`, "i").test(t) && k.name.split(" ").length === 1).map((k) => k.id);

/** Careers named in a message, longest match first so "data engineer" beats "engineer". */
export function findCareers<T extends Career>(t: string, careers: T[]): T[] {
  const s = ` ${t.toLowerCase().replace(/[^a-z0-9&/+ ]/g, " ").replace(/\s+/g, " ")} `; const hits: { c: T; at: number; n: number }[] = [];
  for (const c of careers) for (const name of [c.title.toLowerCase(), ...c.aka]) { const m = name.length <= 3 ? s.indexOf(` ${name} `) : s.search(new RegExp(` ${name.replace(/[^a-z0-9 ]/g, ".")}s? `)); if (m >= 0) hits.push({ c, at: m, n: name.length }); }
  hits.sort((a, b) => b.n - a.n); const used: [number, number][] = [], out: { c: T; at: number }[] = [];
  for (const h of hits) { if (used.some(([a, b]) => h.at < b && h.at + h.n > a) || out.some((o) => o.c.slug === h.c.slug)) continue; used.push([h.at, h.at + h.n]); out.push({ c: h.c, at: h.at }); }
  return out.sort((a, b) => a.at - b.at).map((x) => x.c);
}

export function readPriorities(t: string): Partial<Weights> | undefined {
  const s = t.toLowerCase(), o: Partial<Weights> = {};
  if (/(earn|money|salary|pay).{0,25}(first|most|matters|important|lot)|need (the )?money/.test(s) && !/money.{0,20}(not|doesn'?t|isn'?t)/.test(s)) o.money = 85;
  if (/(less|lower) (pay|money|salary)?.{0,20}(love|enjoy)|love (what|the work)|passion/.test(s)) { o.passion = 86; o.money ??= 40; }
  if (/secur|stab|safe/.test(s)) o.stability = 85; if (/flexib|free time|family time|work[- ]life/.test(s)) o.flexibility = 84; if (/make a difference|impact|give back/.test(s)) o.impact = 85;
  return Object.keys(o).length ? o : undefined;
}
