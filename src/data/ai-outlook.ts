import type { Career } from "../core/types";
import research from "./ai-exposure.json";

/**
 * How each career holds up against AI. Two published studies give the exposure; the rest is editorial and labelled so.
 * Digits are 0..9: hands, trust, accountability, judgement | tasks today's tools already draft | how routine the first job is.
 */
type Row = [digits: string, takes: string, stays: string, move: string];
export const AI_ROWS: Record<string, Row> = {
  "software-developer": ["035788", "Standard front-end and back-end code, tests, boilerplate, simple fixes", "Deciding what to build, designing systems, owning what breaks, reviewing what AI wrote", "Go past one language. Learn system design, security and a business area, and ship things you maintain yourself."],
  "devops-engineer": ["025766", "Scripts, configuration files, log summaries", "Judging risk during an outage, designing for failure, owning uptime", "Learn how systems fail, not only how to configure them. Take part in real incidents."],
  "cybersecurity-analyst": ["037866", "First sorting of alerts, routine reports", "Outthinking a live attacker, deciding what to shut down, answering for the decision", "Move from watching alerts to investigating, testing or securing AI systems themselves."],
  "it-support": ["243578", "Password resets, standard answers, basic troubleshooting", "Hands-on hardware, unusual faults, calming someone who is stuck", "Use it as a doorway. Move towards networks, security or cloud within two years."],
  "data-analyst": ["033688", "Queries, charts, first-draft summaries", "Asking the right question, spotting data that lies, being trusted by those who decide", "Know one industry deeply, and own a decision rather than a dashboard."],
  "data-scientist": ["024777", "Standard models, code, exploratory charts", "Framing the problem, designing honest experiments, explaining uncertainty", "Go deep on causal questions and experiments, where a wrong answer is costly."],
  "data-engineer": ["015667", "Routine pipelines and transformations", "Designing data others rely on, tracing subtle faults, controlling cost", "Learn architecture and data quality, not only tools."],
  "ml-engineer": ["025865", "Standard training code and glue code", "Judging whether a model is safe to use, evaluation, new system design", "Specialise in evaluation and reliability. Someone has to prove the AI works."],
  "product-manager": ["066956", "Notes, specs, market summaries", "Choosing, saying no, and getting people who disagree to commit", "Spend your time with customers. Build taste and a record of decisions."],
  "business-analyst": ["064678", "Requirements drafts, process maps, meeting notes", "Finding out what people are not saying, and settling conflicts between teams", "Move from writing requirements to leading change."],
  "ux-designer": ["044878", "Standard screens, layouts, variations", "Understanding people, judging what is right, defending it", "Do real research and own whole problems. Screens alone are becoming cheap."],
  "ux-researcher": ["065866", "Transcripts, summaries, survey drafts", "Sitting with someone and noticing what they did not say", "Be the person who changes decisions, not the person who writes reports."],
  "graphic-designer": ["032788", "Simple logos, banners, stock-style images, resizing", "An original idea, a brand held together over years, a client's trust", "Move up to brand direction and concepts. Production work is going first."],
  "interior-designer": ["566644", "Mood boards, renderings, first layouts", "Reading a client and a real room, managing trades, solving site surprises", "Get good at sites, budgets and building rules."],
  "industrial-designer": ["634854", "Concept images, variations", "Making it comfortable in the hand and possible to manufacture", "Stay close to the workshop and the factory."],
  "operations-manager": ["577734", "Rotas, forecasts, reports", "Handling people and surprises on the day, and answering for the result", "Learn to run a team that includes AI tools, and to spot when they are wrong."],
  "project-manager": ["176756", "Plans, status reports, meeting notes", "Getting people to agree, unblocking, telling hard truths early", "Take on messy projects with real stakes. Tracking alone will not be enough."],
  "management-consultant": ["066868", "Research, slides, first-draft analysis", "Trust at senior level, judgement, making change happen", "Build deep knowledge of one industry early. Junior analysis is what AI does best."],
  "digital-marketer": ["033688", "Ad copy, posts, keyword lists, routine reports", "Knowing an audience, original ideas, owning the budget", "Run whole campaigns and own the number. Posting content is no longer a job by itself."],
  "brand-manager": ["055856", "Research summaries, briefs, content drafts", "Deciding what a brand stands for, and holding that line", "Own a budget and a result as early as you can."],
  "content-strategist": ["023799", "Blog posts, product descriptions, social captions", "Original reporting, a real voice, lived expertise, editorial judgement", "Write about something you truly know. Generic writing has lost most of its value."],
  "sales-executive": ["275557", "Lead lists, outreach emails, call notes", "Trust in a large or complicated purchase, reading the room", "Move towards complex sales and long relationships. Scripted selling is going."],
  "customer-success": ["084567", "Standard replies, health reports", "Rescuing a relationship, understanding what a client really needs", "Take on fewer, larger clients and learn their business."],
  accountant: ["048666", "Data entry, reconciliations, routine returns", "Signing off, judgement in grey areas, advising a worried owner", "Get the professional qualification. Bookkeeping alone is exposed; accountability is not."],
  "financial-analyst": ["036677", "Models from templates, report summaries", "Judging assumptions, owning a recommendation", "Learn an industry well enough to know when the model is wrong."],
  "financial-planner": ["088645", "Portfolio suggestions, plan drafts", "Being trusted through a divorce, a death or a market crash", "Invest in the relationship and the licence."],
  actuary: ["038656", "Standard calculations, data preparation", "Signing off risk, choosing assumptions, explaining them to regulators", "Finish the exams. The signature is the protection."],
  lawyer: ["079858", "Research, contract review, first drafts", "Advocacy, negotiation, judgement, legal responsibility", "Get in front of clients and courts early. Document review is shrinking."],
  paralegal: ["035488", "Document review, research, form filling", "Handling clients, court procedure, catching what looks wrong", "Specialise, or use it as a step to a licence."],
  "policy-analyst": ["056766", "Literature reviews, briefing drafts", "Knowing what is politically possible, consulting people, answering for advice", "Build field knowledge and relationships in one policy area."],
  "registered-nurse": ["999722", "Notes, monitoring alerts, scheduling", "Hands-on care, noticing a change, comforting, acting in an emergency", "Learn to question what a monitoring tool tells you."],
  doctor: ["899933", "Notes, reading some scans, suggesting diagnoses", "Examining, deciding with the patient, procedures, legal responsibility", "Use AI as a second opinion. Keep your own diagnostic skill sharp."],
  physiotherapist: ["998621", "Exercise plans, notes", "Hands-on treatment, keeping someone going when it hurts", "Build hands-on specialisms and long-term patients."],
  "occupational-therapist": ["898721", "Notes, equipment suggestions", "Working in someone's own home, adapting to one life", "Go where people are: homes, schools, workplaces."],
  "lab-technologist": ["638444", "Reading standard slides and results", "Handling odd samples, quality control, running the equipment", "Move towards molecular methods, quality or supervising automated labs."],
  radiographer: ["878433", "Image checks, positioning suggestions", "Positioning a person in pain, safety, judgement in emergencies", "Train in MRI, CT or ultrasound."],
  "dental-hygienist": ["988411", "Charting, reading X-rays", "Precise work in a real mouth, on a nervous person", "Very little needed. Add patient education skills."],
  "health-manager": ["278844", "Rotas, reports, demand forecasts", "Hard decisions about people and money, answering to regulators", "Learn how to bring AI into care safely. Few managers can."],
  "school-teacher": ["597743", "Lesson plans, worksheets, some marking", "Running a room, motivating a teenager, safeguarding", "Teach what AI cannot check: discussion, making, reasoning out loud."],
  "special-educator": ["798822", "Plan drafts, adapted materials", "Trust, patience, reading a child who cannot tell you", "Learn assistive technology as well."],
  "instructional-designer": ["024688", "Course drafts, quizzes, narration", "Finding the real problem, proving that people learned", "Become the one who measures results, not the one who builds slides."],
  "corporate-trainer": ["384645", "Slides, handouts, basic courses", "Holding a room, coaching, changing how a team behaves", "Move towards coaching leaders and teaching people to work with AI."],
  counsellor: ["397732", "Notes, exercises between sessions", "A real relationship, safety, being accountable for a person's care", "Get accredited. Deepen one specialism."],
  "clinical-psychologist": ["399833", "Test scoring, report drafts", "Formulating what is going on, treating complex cases, responsibility", "Protect your clinical hours and specialise."],
  "org-psychologist": ["055855", "Survey analysis, report drafts", "Designing fair systems, being believed by leaders", "Specialise in how people and AI work together."],
  "social-worker": ["699821", "Case notes, form filling", "Visiting, judging risk, standing up for someone", "Very little needed. Use AI to win back time from paperwork."],
  "video-editor": ["122789", "Cutting clips, captions, basic colour, simple reels", "Story, taste, pace, directing a shoot, a client who trusts your eye", "Move from cutting footage to deciding the story. Basic editing is becoming a button."],
  journalist: ["477866", "Rewriting releases, summaries, routine reports", "Getting someone to talk, being there, checking, legal responsibility", "Report in person. Build sources nobody else has."],
  "audio-producer": ["533745", "Noise removal, basic mixes, synthetic voices", "Directing a performance, live sound, shaping a story", "Favour live work and long-form storytelling."],
  animator: ["122878", "Backgrounds, in-between frames, simple motion graphics", "Direction, acting through movement, a consistent world", "Aim for direction and character work."],
  "game-designer": ["033956", "Art drafts, dialogue, simple code", "Knowing what is fun, balancing, holding a vision", "Finish small games. Taste shows in finished work."],
  photographer: ["744645", "Stock and product images, retouching", "Being there: weddings, news, real people on real days", "Move away from stock and simple product shots."],
  "pr-specialist": ["165766", "Press releases, media lists, monitoring", "Relationships with journalists, calm advice in a crisis", "Get close to leaders and to crisis work."],
  "technical-writer": ["014599", "Manuals, reference pages, release notes", "Working out what users misunderstand, checking accuracy, designing the whole system", "Own the documentation system and test it on real users. Drafting is going."],
  "research-scientist": ["645945", "Literature searches, data analysis, code", "New questions, lab skill, judging a strange result", "Learn to direct AI in research while keeping hands-on methods."],
  "environmental-scientist": ["646643", "Report drafts, data processing", "Fieldwork, judging a real site, signing an assessment", "Keep going outdoors. Get professionally certified."],
  "sustainability-consultant": ["156766", "Footprint calculations, report drafts", "Getting a sceptical company to change, auditing claims", "Move from reporting to making changes happen."],
  "mechanical-engineer": ["637844", "Simulation set-up, routine drawings", "Testing real parts, safety judgement, factory problems", "Stay near machines. Learn robotics."],
  "civil-engineer": ["649843", "Standard calculations, drawings", "Site judgement, legal sign-off, public safety", "Get licensed. Your signature carries the weight."],
  "electrical-engineer": ["537844", "Circuit suggestions, simulation, code", "Testing hardware, safety, power systems in the field", "Power and energy work is a strong direction."],
  "logistics-analyst": ["335667", "Forecasts, route planning, reports", "Handling disruption, negotiating with suppliers", "Learn the physical operation, and manage exceptions."],
  "procurement-specialist": ["066656", "Price comparison, contract drafts", "Negotiation, supplier trust, accountability for spending", "Own supplier relationships and complex contracts."],
  "event-planner": ["775734", "Schedules, invitations, supplier lists", "Being there when it goes wrong, relationships, atmosphere", "Run live events with real risk."],
  "hr-specialist": ["077656", "Screening CVs, job adverts, policy drafts", "Difficult conversations, fairness, handling a grievance", "Move towards employee relations and away from admin."],
  "urban-planner": ["267744", "Map analysis, report drafts", "Public meetings, trade-offs, legal decisions", "Build negotiation and community skills."],
  "gis-analyst": ["324567", "Map making, image classification", "Field checks, knowing what the data misses", "Pair it with a field such as emergency response or planning."],
  electrician: ["979611", "Quotes, looking up regulations", "Working safely in a real, messy building, being licensed", "Add solar, EV charging and smart systems."],
  "hvac-technician": ["978611", "Diagnosis hints, quotes", "Finding and fixing faults on site in any weather", "Train in heat pumps and building controls."],
  carpenter: ["965611", "Cutting lists, quotes, design sketches", "Skilled hands in spaces that are never square", "Do fitted and custom work. Factory work is easier to automate."],
  chef: ["965722", "Recipe ideas, ordering, menu costs", "Tasting, timing, leading a kitchen", "Learn to run a kitchen, not only a station."],
  "aircraft-mechanic": ["969611", "Looking up manuals, predicting part failures", "Inspecting, repairing, and signing that it is safe", "Get fully licensed. Add avionics."],
  "renewable-technician": ["957511", "Monitoring, predicting faults", "Climbing, repairing, working safely at height", "Add high-voltage or battery storage skills."],
  founder: ["376954", "Websites, copy, bookkeeping, research", "Spotting a need, earning trust, carrying the risk", "Use AI to do more with fewer people."],
  "ai-automation": ["054866", "Simple automations from a description", "Understanding messy work, checking results, changing habits", "Know one industry deeply. The tools will keep changing."],
};
/** For skills: 0 people-held, 1 mixed, 2 AI already does much of the basic version. */
const HIGH = "javascript testing seo copywriting content-planning dataviz spreadsheets sql crm paid-ads accounting visual-design video-editing python writing ml".split(" ");
const LOW = "patient-care negotiation people-management coaching listening conflict facilitation teaching case-work presenting electrical-basics mechanical-repair refrigeration joinery cooking events safety stakeholders lab reporting".split(" ");
export const skillExposure = (id: string): 0 | 1 | 2 => (HIGH.includes(id) ? 2 : LOW.includes(id) ? 0 : 1);

export const PROTECTIONS = {
  hands: ["Skilled hands", "Physical work in places that are never the same twice"], trust: ["Human trust", "People want a person, face to face"],
  accountability: ["Someone must answer for it", "A licence, a signature or legal responsibility"], judgement: ["Judgement", "Unclear problems, taste and choices with no right answer"],
} as const;
export type Protection = keyof typeof PROTECTIONS;
export type Band = "strong" | "fair" | "changing" | "pressure";
export const BANDS: Record<Band, { label: string; short: string }> = { strong: { label: "Strongly protected", short: "strongly protected" }, fair: { label: "Fairly protected", short: "fairly protected" }, changing: { label: "Changing fast", short: "changing fast" }, pressure: { label: "Under pressure", short: "under pressure" } };
/** Nearly every job needs some judgement, so it only counts as protection when it is most of the work. */
export const protects = (o: Record<Protection, number>, k: Protection) => o[k] >= (k === "judgement" ? 0.85 : 0.6);
export const bandOf = (n: number): Band => (n >= 68 ? "strong" : n >= 52 ? "fair" : n >= 38 ? "changing" : "pressure");
export interface AiOutlook {
  /** 0..100, higher holds up better */
  start: number; later: number; startBand: Band; laterBand: Band;
  protections: Record<Protection, number>; top: Protection[]; takes: string; stays: string; move: string;
  /** Share of US occupations that score lower for AI exposure, in each study */
  study?: { microsoft?: number; openai?: number };
}
export const AI_SOURCES = [
  { id: "microsoft", title: "Microsoft Research, Working with AI (Tomlinson and others)", url: "https://github.com/microsoft/working-with-ai", note: "How well AI chat handles the tasks of each US occupation. CC BY 4.0." },
  { id: "openai", title: "GPTs are GPTs (Eloundou and others)", url: "https://github.com/openai/GPTs-are-GPTs", note: "How many of each US occupation's tasks a language model could speed up. MIT licence." },
] as const;

const cache = new Map<string, AiOutlook>();
/** Outlook = low exposure 22% (half published studies, half today's tools), hands 24%, judgement 23%, trust 17%, accountability 14%.
 * First jobs lose more when their work is routine, because that is where payroll studies find the damage so far. */
export function aiOutlook(c: Pick<Career, "slug" | "codes">): AiOutlook {
  const hit = cache.get(c.slug); if (hit) return hit;
  const [d, takes, stays, move] = AI_ROWS[c.slug]; const [h, t, a, j, now, junior] = [...d].map((x) => Number(x) / 9);
  const study = c.codes.US ? (research as Record<string, { microsoft?: number; openai?: number }>)[c.codes.US] : undefined; const vals = study ? Object.values(study) : [];
  const published = vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length / 100 : now, exposure = 0.5 * published + 0.5 * now;
  const later = Math.round(100 * (0.22 * (1 - exposure) + 0.24 * h + 0.17 * t + 0.14 * a + 0.23 * j) + 5), start = Math.round(Math.max(4, later - 24 * junior ** 1.3));
  const protections = { hands: h, trust: t, accountability: a, judgement: j }; const top = (Object.keys(protections) as Protection[]).filter((k) => protects(protections, k)).sort((x, y) => protections[y] - protections[x]);
  const out = { start: Math.min(95, start), later: Math.min(95, later), startBand: bandOf(start), laterBand: bandOf(later), protections, top, takes, stays, move, study }; cache.set(c.slug, out); return out;
}
/** A person's own skills, read the same way. */
export function skillReadout(ids: string[]) {
  const by = (n: number) => ids.filter((s) => skillExposure(s) === n), exposed = by(2), mixed = by(1), held = by(0); const n = ids.length;
  const verdict = !n ? "none" : held.length === 0 && exposed.length / n >= 0.5 ? "thin" : held.length / n >= 0.4 ? "solid" : "mixed"; return { exposed, mixed, held, verdict } as const;
}
