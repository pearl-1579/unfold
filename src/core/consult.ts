import { COUNTRY_PACKS, money, type LocalCareer } from "../data/countries";
import { SKILL_BY_ID } from "../data/skills";
import { aiOutlook, BANDS, PROTECTIONS } from "../data/ai-outlook";
import type { Career, Friction, Match, Profile, Recommendation } from "./types";
import { COMPONENTS } from "./types";
import type { Patch, Proposal, Reply } from "./ai-contract";
import { compareCareers, verdict } from "./compare";
import { findCareers, learnSkills, readFacts, readPriorities, readText } from "./listen";
import { COMPONENT_LABELS, matchAll, matchCareer, recommend, skillCoverage } from "./match";
import { clarity, dimScore, inline, LABELS } from "./profile";
import { buildRoadmap } from "./roadmap";
import { simulate, usefulSkills, type Scenario } from "./simulate";

const list = (x: string[]) => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} and ${x.at(-1)}`);
const lc = inline;
let n = 0; const prop = (label: string, patch: Patch): Proposal => ({ id: `p${Date.now().toString(36)}${n++}`, label, patch, status: "open" });

/** The consultant without a language model. Every answer is computed from the same engine that made the matches. */
export function consultDemo(message: string, p: Profile, careers: LocalCareer[], all: Career[], context: { lastCareer?: string } = {}): Reply & { career?: string } {
  const t = message.toLowerCase(), pack = COUNTRY_PACKS[p.facts.country ?? "XX"];
  const matches = matchAll(p, careers), recs = recommend(p, careers, matches), by = new Map(careers.map((c) => [c.slug, c]));
  const named = findCareers(message, careers); const c = named[0] ?? (context.lastCareer ? by.get(context.lastCareer) : undefined) ?? by.get(recs[0].match.slug)!; const m = matches.find((x) => x.slug === c.slug)!;
  const top = recs.slice(0, 3).map((r) => by.get(r.match.slug)!);
  const out = (reply: string, suggestions: string[], proposals: Proposal[] = [], career = c.slug) => ({ reply, suggestions, proposals, heard: [], career });
  const whatIf = (s: Scenario, lead: string, label?: string, patch?: Patch) => {
    const r = simulate(p, all, [s]); const name = (x: string) => by.get(x)!.title;
    const lines = [lead, r.summary]; if (r.up.length) lines.push(`Moving up: ${list(r.up.slice(0, 3).map((x) => `${name(x.slug)} (${x.before.score} to ${x.after.score})`))}. ${r.up[0].because}`); if (r.down.length) lines.push(`Moving down: ${list(r.down.slice(0, 3).map((x) => `${name(x.slug)} (${x.before.score} to ${x.after.score})`))}.`);
    return out(lines.join("\n\n"), [`Why ${name(r.top[0].slug)}?`, "What should I learn first?", "What are the downsides?"], label && patch ? [prop(label, patch)] : [], r.top[0].slug);
  };

  if (/\b(suicid|kill myself|end my life|self[- ]?harm|hopeless|can'?t go on|no point (in )?living)\b/.test(t)) return out("I am glad you said that, and careers can wait. Are you safe right now? Are you having thoughts of ending your life?\n\nPlease reach out to someone you trust, or a local crisis line or emergency service, today. If it would help, I can help you find words to ask someone to be with you.", ["Help me word a message to someone"], []);
  if (clarity(p) < 0.25 && !named.length) return out("I do not know enough about you yet to give advice worth having. Take the assessment (about 6 minutes) or tell me what you do now, what you enjoy and what you want to avoid.", ["I enjoy solving problems but hate meetings", "I have limited money for courses", "I want to work remotely"], []);

  const wants = (re: RegExp) => re.test(t);
  if (wants(/\bai\b|automat(ed|ion)|robots?|chatgpt/) && wants(/replac|threat|safe|protect|risk|tak(e|ing) (over|my|the)|proof|future|surviv|kill|worr|secure|automated/) && !named.some((x) => ["ai-automation", "ml-engineer"].includes(x.slug))) {
    if (named.length || wants(/\b(this|it|that) (career|job|role|work)\b|\b(replace|take) (it|this|me)\b/)) { const o = aiOutlook(c); return out(`${c.title}: experienced people are ${BANDS[o.laterBand].short}, and first jobs are ${BANDS[o.startBand].short}. That is our estimate, not a forecast.\n\nWhat AI already does: ${lc(o.takes)}.\nWhat still needs a person: ${lc(o.stays)}.\n\n${o.move}`, ["Which careers hold up best against AI?", "What should I learn first?", "What are the downsides?"], p.facts.aiConcern === "high" ? [] : [prop("Steer me towards work AI cannot easily take", { facts: { aiConcern: "high" } })]); }
    const safe = matches.map((x) => ({ x, c: by.get(x.slug)! })).filter((q) => aiOutlook(q.c).laterBand === "strong").slice(0, 4);
    return out(`No career is certain. The ones that hold up best have at least one of four things: skilled hands, human trust, someone who must answer for the result, or judgement on unclear problems.\n\nAmong careers like that, these fit you best:\n${safe.map((q) => `- ${q.c.title}, match ${q.x.score}. Protected by ${list(aiOutlook(q.c).top.slice(0, 2).map((k) => PROTECTIONS[k][0].toLowerCase()))}.`).join("\n")}\n\nThe first job is usually the weak point, even in careers that last.`, [`Why ${lc(safe[0].c.title)}?`, `Will AI replace ${lc(top[0].title)} jobs?`], p.facts.aiConcern === "high" ? [] : [prop("Steer me towards work AI cannot easily take", { facts: { aiConcern: "high" } })], safe[0].c.slug);
  }
  if (named.length >= 2 || /\b(compare|which (career|one|job|is better)|better for me|versus|\bvs\b)/.test(t)) {
    const pick = (named.length >= 2 ? named.slice(0, 3) : named.length === 1 ? [named[0], top.find((x) => x.slug !== named[0].slug)!] : top.slice(0, 2)).map((x) => ({ c: x, m: matches.find((k) => k.slug === x.slug)! }));
    const rows = compareCareers(p, pick); const keys = rows.filter((r) => r.id !== "fit").slice(0, 4);
    return out([verdict(p, pick, rows), `On what you care about most:\n${keys.map((r) => `${r.label}: ${r.values.map((v, i) => `${pick[i].c.title}, ${lc(v.text)}`).join("; ")}`).join("\n")}`, pick.flatMap((x) => x.m.flags.slice(0, 1).map((f) => `For ${x.c.title}: ${lc(f.text)}`)).join(" ")].filter(Boolean).join("\n\n"), [`Would I enjoy ${lc(pick[0].c.title)} work?`, "What if I want a higher salary?", `What would I learn first for ${lc(pick[0].c.title)}?`], [], pick[0].c.slug);
  }
  if (wants(/(don'?t|do not|dislike|hate|avoid|without|no) .{0,18}(cod|program)/)) return whatIf({ kind: "avoid", friction: "coding" }, "Then let's treat coding as something to steer around.", "Avoid careers built on coding", { avoid: "coding" });
  const fr: [RegExp, Friction, string][] = [[/maths?|numbers/, "maths", "heavy maths"], [/sales|selling/, "selling", "selling"], [/public speaking|presenting|presentations/, "presenting", "speaking to a room"], [/night|shift|weekend|on[- ]call/, "shifts", "nights and on-call"], [/desk|sitting/, "desk", "desk work"]];
  if (wants(/(don'?t|do not|dislike|hate|avoid|without)\b/)) for (const [re, f, label] of fr) if (re.test(t)) return whatIf({ kind: "avoid", friction: f as "maths" }, `Understood. Here is what changes if we steer you away from ${label}.`, `Avoid ${label}`, { avoid: f });
  if (wants(/remote|from home|wfh/)) return whatIf({ kind: "remote" }, "If remote is a must, some paths simply drop out.", "Only fully remote work", { facts: { remote: "remote" } });
  if (wants(/relocat|move (city|cities|abroad|away)|cannot move|can'?t move/)) {
    const good = matches.filter((x) => by.get(x.slug)!.env.remote >= 0.6).slice(0, 3).map((x) => by.get(x.slug)!.title);
    return out(`Staying put narrows where you apply more than what you can do. Of your matches, ${list(good)} are the ones most often done remotely.\n\nFor the rest, check local demand before you invest: search ${pack.jobs[0].title} for the exact title within your commuting distance. Fewer than ten openings in a month is a warning sign.`, ["Which is best for working remotely?", "Compare my top two", "What are the downsides?"], p.facts.relocate === "no" ? [] : [prop("I cannot relocate", { facts: { relocate: "no" } })]);
  }
  if (wants(/limited money|no money|afford|cheap|free course|budget|expensive/)) {
    const r = simulate(p, all, [{ kind: "budget", value: 0 }]); const paid = r.top.map((x) => by.get(x.slug)!).filter((x) => !(x.edu.gated && x.edu.floor >= 4)).slice(0, 3);
    return out(`You do not need to pay your way in for ${list(paid.map((x) => lc(x.title)))}. Finished work counts for more than certificates there.\n\n${pack.inName[0].toUpperCase() + pack.inName.slice(1)}, start with ${pack.training.map((x) => `${x.title} (${lc(x.note.replace(/\.$/, ""))})`).join(" and ")}. Your roadmap leaves out paid courses when your budget is set to free only.`, [`Plan the next six months for ${lc(paid[0].title)}`, "Can I do this without another degree?"], p.facts.budget === 0 ? [] : [prop("Free courses only", { facts: { budget: 0 } })], paid[0].slug);
  }
  if (wants(/without (another |a |any )?(degree|college|university)|need (another |a )?degree|another degree|no degree/)) {
    const have = p.facts.education ?? 1, open = c.edu.floor <= have;
    if (c.edu.gated && m.parts.education.score < 70) { const alt = matches.map((x) => by.get(x.slug)!).filter((x) => !x.edu.gated && x.edu.floor <= have).slice(0, 3); return out(`For ${lc(c.title)}, no. ${c.edu.text}${c.licence ? ` ${c.licence}` : ""}\n\nPaths near it that do not ask for a new degree: ${list(alt.map((x) => x.title))}.`, [`Why ${lc(alt[0].title)}?`, `Compare ${lc(c.title)} and ${lc(alt[0].title)}`], p.facts.study === "none" ? [] : [prop("No more formal study", { facts: { study: "none" } })]); }
    return out(`${open ? "Yes, that is realistic" : "Possibly, though it is the harder route"}. ${c.edu.text}\n\nWays in that people use: ${list(c.routes.map(lc))}. The first job title to aim for is usually ${lc(c.entry[0])}.`, [`Plan the next six months for ${lc(c.title)}`, "What are the downsides?"]);
  }
  if (wants(/salary|\bearn|money|\bpay\b|\bpaid\b|income|\brich\b/)) {
    if (named.length) { const pay = c.localPay; return out(pay ? `${pack.inName[0].toUpperCase() + pack.inName.slice(1)}: ${money(pay.mid, pack)} a year (${lc(pay.midLabel)}).${pay.levels ? `\n${pay.levels.map((l) => `${l.label}: ${money(l.low, pack)}${l.high ? ` to ${money(l.high, pack)}` : ""}`).join("\n")}` : ""}\n\nSource: ${pay.source}, ${pay.date}. ${pay.caveat}` : `We do not hold a reliable figure for ${lc(c.title)} ${pack.inName}, so I will not guess a number. Against other careers there we rate it level ${c.localPayLevel} of 5, which is our own judgement. Check ${pack.wageLookup.title} for the current figure.`, ["What if I want a higher salary?", `Is ${lc(c.title)} secure work?`]); }
    return whatIf({ kind: "priority", more: "money" }, "Here is what happens if pay leads.", "Make money my first priority", { priorities: { money: 95 } });
  }
  const fact = readFacts(message);
  if (fact.country && fact.country !== p.facts.country) return whatIf({ kind: "country", value: fact.country }, `Country changes a lot: pay, licences and study routes. Here is your picture ${COUNTRY_PACKS[fact.country].inName}.`, `I want to work ${COUNTRY_PACKS[fact.country].inName}`, { facts: { country: fact.country, ...(fact.hoursPerWeek ? { hoursPerWeek: fact.hoursPerWeek } : {}) } });
  const hours = t.match(/(\d{1,2})\s*(hours?|hrs?)/);
  if (hours && !wants(/plan|roadmap/)) { const v = Math.min(60, +hours[1]); const r = buildRoadmap({ ...p, facts: { ...p.facts, hoursPerWeek: v } }, c, 6); return out(`At ${v} hours a week you have about ${r.availableHours} hours in six months. For ${lc(c.title)}, covering every skill gap would take about ${r.realisticMonths} months.${r.deferred.length ? `\n\nIn six months I would leave out ${list(r.deferred.map(lc))} and get the rest solid.` : "\n\nSix months is enough to cover the gaps."}`, ["What should I learn first?", "Compare my top two"], [prop(`I have ${v} hours a week`, { facts: { hoursPerWeek: v } })]); }
  const learn = learnSkills(message);
  if (wants(/(if|when|after|should) i (learn|study|knew|know|pick up)/) && learn.length) return whatIf({ kind: "skill", id: learn[0] }, `${SKILL_BY_ID[learn[0]].name} takes roughly ${SKILL_BY_ID[learn[0]].hours} hours to reach useful level (our estimate).`);
  if (wants(/\b(learn|six months|6 months|next (few|three|3|6|12) months|roadmap|plan|start with|first step|begin)\b/)) {
    const mo = +(t.match(/(\d{1,2}) months?/)?.[1] ?? 6); const months = [3, 6, 12, 18].reduce((a, b) => (Math.abs(b - mo) < Math.abs(a - mo) ? b : a)); const r = buildRoadmap(p, c, months);
    return out([`For ${lc(c.title)}, at ${r.hoursPerWeek} hours a week:`, r.milestones.filter((x) => ["learn", "project", "study", "portfolio"].includes(x.type)).slice(0, 5).map((x) => `Month ${x.month}: ${x.title} (about ${x.hours} hours)`).join("\n"), r.notes[0], "The full version, with resources you can tick off, is on your Roadmap page."].join("\n\n"), [`What if I learn ${usefulSkills(p, careers, 1)[0]?.name ?? "SQL"}?`, "What if I only have five hours a week?"]);
  }
  if (wants(/enjoy|like (it|this|the)|happy|hate it|boring|day[- ]to[- ]day|typical day|what('s| is) it like/)) {
    const good = m.parts.interest.score >= 65; return out(`${good ? "I think so, with one caution" : "I have doubts"}. ${m.parts.interest.note} ${m.parts.personality.note}\n\nA normal week includes ${list(c.days.slice(0, 3).map(lc))}.\n\nThe part to test is this: ${lc(c.downs[0])}. Before you commit, ${lc(c.projects[0])}. If you put that off for weeks, that tells you something too.`, ["What are the downsides?", `Which careers are close to ${lc(c.title)}?`, "What should I learn first?"]);
  }
  if (wants(/downside|disadvantage|risk|worst|problem|catch|stress/)) return out(`The honest list for ${lc(c.title)}:\n${c.downs.map((d) => `- ${d}`).join("\n")}\n\n${m.flags.length ? `For you in particular: ${m.flags.slice(0, 2).map((f) => f.text).join(" ")}` : "None of these clash with anything you told me you want to avoid."}`, ["Would I actually enjoy it?", "Compare my top two", "What is a calmer alternative?"]);
  if (wants(/calm|secure|stable|alternative|similar|close to|other (options|careers)|else/)) {
    const near = matches.filter((x) => x.slug !== c.slug).map((x) => ({ x, c: by.get(x.slug)! })).filter((o) => !wants(/calm/) || o.c.env.calm > c.env.calm).filter((o) => !wants(/secure|stable/) || o.c.env.stability >= 0.75).slice(0, 3);
    return out(`Close to ${lc(c.title)} for you:\n${near.map((o) => `- ${o.c.title}, ${o.x.score}. ${o.x.parts.interest.note}`).join("\n")}`, [`Why ${lc(near[0].c.title)}?`, `Compare ${lc(c.title)} and ${lc(near[0].c.title)}`], [], near[0].c.slug);
  }
  if (wants(/\bwhy\b|recommend|explain|reason|suit|fit me|good for me|right for me/)) {
    const rank = matches.findIndex((x) => x.slug === c.slug) + 1; const parts = [...COMPONENTS].sort((a, b) => m.parts[b].score * m.parts[b].weight - m.parts[a].score * m.parts[a].weight); const low = [...COMPONENTS].sort((a, b) => m.parts[a].score - m.parts[b].score)[0]; const q = m.reasons.flatMap((r) => r.evidence).slice(0, 2);
    return out([`${c.title} scores ${m.score} for you, number ${rank} of ${matches.length}. ${m.reasons.slice(0, 2).map((r) => r.text).join(" ")}`, q.length ? `It comes from what you told us: ${list(q.map((e) => `“${e.quote.replace(/[“”]/g, "")}”`))}.` : "", `It scores highest on ${lc(COMPONENT_LABELS[parts[0]])} (${m.parts[parts[0]].score}) and ${lc(COMPONENT_LABELS[parts[1]])} (${m.parts[parts[1]].score}). The weakest part is ${lc(COMPONENT_LABELS[low])} (${m.parts[low].score}): ${lc(m.parts[low].note)}`].filter(Boolean).join("\n\n"), ["Would I actually enjoy it?", "What are the downsides?", "What should I learn over the next six months?"]);
  }
  if (named.length) { const cov = skillCoverage(p.facts.skills, c); return out(`${c.what}\n\nYour match is ${m.score}. ${m.parts.interest.note} ${cov.has.length ? `You already have ${list(cov.has.map((s) => lc(SKILL_BY_ID[s].name)))}.` : ""} ${m.flags[0]?.text ?? ""}`, [`Why ${lc(c.title)}?`, "What are the downsides?", `How much does ${lc(c.title)} pay?`]); }
  // New information rather than a question: offer to record it.
  const f = readFacts(message), heard = readText(message, "chat", "conversation").evidence; const keys = Object.keys(f).filter((k) => JSON.stringify(f[k as never]) !== JSON.stringify(p.facts[k as never]));
  if (keys.length || heard.length) {
    const patch: Patch = {}; if (keys.length) { patch.facts = Object.fromEntries(keys.filter((k) => k !== "skills").map((k) => [k, f[k as never]])); if (f.skills) patch.addSkills = f.skills; } const av = heard.find((e) => e.dim.startsWith("avo.")); if (av) patch.avoid = av.dim.slice(4) as Friction;
    if (Object.keys(patch.facts ?? {}).length || patch.avoid || patch.addSkills?.length) return out("That is useful, and it could change your matches. I have not saved anything. Want me to add it to your profile?", ["What would change?", "Show my top matches"], [prop(short(message), patch)]);
  }
  return out(`I can answer best when a question is about a career, a constraint or a next step. Your closest matches right now are ${list(top.map((x) => x.title))}.`, [`Why ${lc(top[0].title)}?`, "Compare my top two", "What should I learn over the next six months?"]);
}
const short = (s: string) => (s.length > 90 ? `${s.slice(0, 87)}...` : s);

/* ---------------------------------------------------------------- discovery conversation without a model */
const TOPICS: { id: string; need: (p: Profile) => boolean; ask: (p: Profile) => string; chips: string[]; name: string }[] = [
  { id: "now", name: "what you do now", need: (p) => !p.facts.stage && !p.facts.education, ask: () => "Tell me where you are right now. What do you do or study, and in which country?", chips: ["I'm a student in India", "I work in an office and want to switch careers", "I'm finishing school"] },
  { id: "pull", name: "what pulls you", need: (p) => !p.evidence.some((e) => e.dim.startsWith("dir.")), ask: () => "Think of the last time you lost track of time. What were you doing?", chips: ["Fixing or building something", "Helping a friend through something", "Designing or writing"] },
  { id: "avoid", name: "what drains you", need: (p) => !p.evidence.some((e) => e.dim.startsWith("avo.")), ask: () => "And the opposite. What kind of task do you keep putting off or dread?", chips: ["I hate public speaking", "I don't like coding", "I can't stand repetitive work"] },
  { id: "good", name: "what you are good at", need: (p) => p.evidence.filter((e) => e.dim.startsWith("abl.")).length < 2, ask: () => "What do people come to you for, even when it is not your job?", chips: ["Checking details", "Explaining things", "Making a plan and leading it"] },
  { id: "money", name: "money and security", need: (p) => !p.prioritiesStated, ask: () => "How much does money matter in this choice, compared with enjoying the work or feeling secure?", chips: ["Earning well comes first", "I would take less for work I love", "Security matters most"] },
  { id: "limits", name: "time and budget", need: (p) => p.facts.hoursPerWeek === undefined, ask: () => "What can you put in? Roughly how many hours a week, and is there money for courses?", chips: ["10 hours a week, no money for courses", "5 hours a week", "20 hours a week and I can pay"] },
  { id: "skills", name: "skills", need: (p) => !p.facts.skills?.length, ask: () => "Which tools or skills could you use at work tomorrow? Excel, video editing, teaching, anything counts.", chips: ["Excel and presentations", "Python and SQL", "Canva and video editing"] },
  { id: "place", name: "where and how you work", need: (p) => !p.facts.remote && !p.facts.relocate, ask: () => "Last thing: would you move for the right job, or do you need to stay put or work from home?", chips: ["I want to work remotely", "I can't relocate", "I would move for the right job"] },
];
export const missingTopics = (p: Profile) => TOPICS.filter((x) => x.need(p)).map((x) => x.name);
export function discoverDemo(message: string, p: Profile, asked: string[], opening = false): Reply & { topic?: string; priorities?: Patch["priorities"] } {
  const got = opening ? { evidence: [], facts: {} } : readText(message, `talk-${asked.length}`, "conversation"); const priorities = opening ? undefined : readPriorities(message);
  const facts: Facts2 = { ...got.facts }; if (/\b(no|without) (money|budget)|can'?t pay/i.test(message)) facts.budget = 0; else if (/i can pay|have savings/i.test(message)) facts.budget = 2;
  if (/move for|happy to move|would move/i.test(message)) facts.relocate = "country"; if (facts.skills) facts.skills = [...new Set([...(p.facts.skills ?? []), ...facts.skills])];
  const next: Profile = { ...p, facts: { ...p.facts, ...facts }, evidence: [...p.evidence, ...got.evidence], prioritiesStated: p.prioritiesStated || !!priorities };
  const topic = TOPICS.find((x) => x.need(next) && !asked.includes(x.id)); const e = got.evidence.find((x) => x.dim.startsWith("dir.")) ?? got.evidence[0];
  const conflict = dimScore(next, "dir.support").value > 0.62 && dimScore(next, "avo.emotional").value > 0.6;
  const react = opening ? "" : e ? (e.dim.startsWith("avo.") ? `Noted: ${LABELS.avo[e.dim.slice(4) as Friction]} is something to steer around.` : e.dim.startsWith("dir.") ? `So ${LABELS.dir[e.dim.slice(4) as "lead"][1]} has a pull on you.` : "That tells me something about your strengths.") : Object.keys(facts).length || priorities ? "Got it." : "Thanks. I did not catch anything I can use there, and that is fine.";
  if (!topic && opening) return { reply: "I already know a fair bit about you from your answers. What did we get wrong, or what matters that we did not ask?", suggestions: ["I hate public speaking", "I want to work remotely", "Show my matches"], proposals: [], heard: [], done: true };
  if (!topic) return { reply: `${react} ${conflict ? "One thing to hold on to: you like helping people, and it can weigh on you. I have kept both. " : ""}I have enough to show you real matches. You can keep talking to sharpen them.`.trim(), suggestions: ["Show my matches"], proposals: [], heard: got.evidence, facts, done: true, priorities };
  return { reply: `${react} ${topic.ask(next)}`.trim(), suggestions: topic.chips, proposals: [], heard: got.evidence, facts, done: false, topic: topic.id, priorities };
}
type Facts2 = Profile["facts"];
export type { Match };
