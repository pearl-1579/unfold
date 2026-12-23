/** Eight compass directions: what kind of work pulls you. Order is the order around the dial. */
export const DIRECTIONS = ["investigate", "analyse", "build", "make", "organise", "lead", "support", "create"] as const;
export const ABILITIES = ["numeracy", "language", "visual", "systems", "people", "leadership", "precision", "strategy"] as const;
export const STYLES = ["autonomy", "structure", "pace", "social", "risk", "evidence"] as const;
export const PRIORITIES = ["money", "passion", "stability", "growth", "flexibility", "creativity", "recognition", "impact"] as const;
export const FRICTIONS = ["coding", "maths", "presenting", "selling", "meetings", "desk", "shifts", "clinical", "emotional", "routine", "writing", "physical"] as const;
export const COUNTRIES = ["US", "CA", "GB", "AU", "IN", "XX"] as const;

export type Direction = (typeof DIRECTIONS)[number];
export type Ability = (typeof ABILITIES)[number];
export type Style = (typeof STYLES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Friction = (typeof FRICTIONS)[number];
export type Country = (typeof COUNTRIES)[number];

export type Dim = `dir.${Direction}` | `abl.${Ability}` | `sty.${Style}` | `avo.${Friction}`;
export type Weights = Record<Priority, number>;

/** One traceable piece of evidence. Every score on the site can be walked back to a list of these. */
export interface Evidence {
  dim: Dim;
  /** 0..1 position on the dimension that this evidence argues for. */
  value: number;
  /** How strongly it argues, roughly 0.3 (hint) to 2 (direct statement). */
  weight: number;
  source: "answer" | "text" | "conversation" | "correction";
  /** Question id or message id. */
  ref: string;
  /** The user's own words or chosen option, for display. */
  quote: string;
}

export type Stage = "school" | "student" | "early" | "experienced" | "switching" | "returning";
export interface Facts {
  country?: Country;
  stage?: Stage;
  /** 1 school leaver, 2 vocational certificate, 3 diploma / associate, 4 bachelor, 5 master, 6 doctorate / professional */
  education?: number;
  field?: string;
  industries?: string[];
  skills?: string[];
  /** 0..3 index into the country's income bands */
  startIncome?: number;
  targetIncome?: number;
  dependants?: "none" | "some" | "many";
  hoursPerWeek?: number;
  /** 0 nothing, 1 small, 2 moderate, 3 substantial */
  budget?: number;
  /** months before they need to be earning in the new role */
  runwayMonths?: number;
  remote?: "any" | "hybrid" | "remote";
  relocate?: "no" | "country" | "abroad";
  study?: "none" | "short" | "degree";
  hoursShape?: "fixed" | "flexible" | "any";
  startup?: "yes" | "maybe" | "no";
  /** What they want to do with the direction they already invested in */
  keepField?: "keep" | "use" | "leave";
  /** How much they want to steer away from work AI can take over */
  aiConcern?: "high" | "some" | "low";
}

export interface Profile {
  facts: Facts;
  evidence: Evidence[];
  /** 0..100 each */
  priorities: Weights;
  /** true once the user has expressed priorities by rank, slider or trade-off */
  prioritiesStated: boolean;
}

export interface Score { value: number; confidence: number; evidence: Evidence[] }

export type SkillLevel = 1 | 2 | 3;
export interface Skill {
  id: string; name: string; group: string;
  /** rough hours from nothing to usable at work; an editorial estimate */
  hours: number;
  learn: { title: string; url: string; cost: "free" | "free-to-start" | "paid" }[];
  practice: string;
}

export type PayKind = "official-median" | "official-going-rate" | "official-scale" | "market-range";
export interface Pay {
  country: Country; kind: PayKind; currency: string;
  /** Annual figure used for comparison inside one country, never across countries */
  mid: number; midLabel: string;
  levels?: { label: string; low: number; high?: number; open?: boolean }[];
  category: string; proxy?: boolean;
  source: string; url: string; date: string; caveat: string;
}

export interface Career {
  slug: string; title: string; industry: string; aka: string[];
  what: string; days: string[]; downs: string[];
  dir: Record<Direction, number>; abl: Record<Ability, number>; sty: Record<Style, number>;
  env: { stability: number; growth: number; flexibility: number; creativity: number; recognition: number; impact: number; balance: number; remote: number; calm: number };
  friction: Partial<Record<Friction, number>>;
  /** 1..5 pay level, editorial, used where no figure is published */
  payLevel: number;
  /** Usual education level, and the lowest level people realistically enter with */
  edu: { usual: number; floor: number; gated: boolean; text: string };
  months: [number, number]; difficulty: number;
  skills: { id: string; level: SkillLevel }[];
  entry: string[]; path: string[]; routes: string[]; certs: string[]; projects: string[];
  codes: { US?: string; CA?: string; GB?: string; AU?: string };
  usOutlook?: { growth: number; title: string; proxy?: boolean };
  pay: Partial<Record<Country, Pay>>;
  emerging?: boolean;
}

export const COMPONENTS = ["interest", "personality", "strengths", "skills", "financial", "lifestyle", "education", "growth", "constraints", "learning", "future"] as const;
export type Component = (typeof COMPONENTS)[number];
export interface ComponentScore { score: number; weight: number; note: string }
export interface Match {
  slug: string; score: number; low: number; high: number;
  parts: Record<Component, ComponentScore>;
  flags: { kind: "conflict" | "caution"; text: string }[];
  reasons: { text: string; evidence: Evidence[] }[];
}
export type BadgeId = "overall" | "earning" | "passion" | "balance" | "transition" | "future" | "unexpected";
export interface Recommendation { match: Match; badges: BadgeId[] }

export type QuestionKind = "single" | "multi" | "rank" | "facts" | "skills" | "text";
export interface Option {
  id: string; label: string; hint?: string; icon?: string;
  signals?: [Dim, number, number?][];
  priorities?: Partial<Weights>;
  facts?: Facts;
}
export interface FactRow { key: keyof Facts; label: string; multi?: boolean; options: { label: string; value: unknown }[] }
export interface Question {
  id: string; kind: QuestionKind; title: string; help?: string; max?: number;
  dims: string[]; core?: number;
  options?: Option[]; rows?: FactRow[];
  /** clarifiers and deep dives declare when they apply; the string is shown to the user */
  when?: string;
  note?: boolean;
}
export interface Answer {
  questionId: string; optionIds?: string[]; facts?: Facts; text?: string; skipped?: boolean;
  /** Validated signals read from the free text, by the AI provider or by the built-in reader */
  heard?: Evidence[];
}
export const DEFAULT_WEIGHTS: Weights = { money: 50, passion: 50, stability: 50, growth: 50, flexibility: 50, creativity: 50, recognition: 50, impact: 50 };
export const emptyProfile = (): Profile => ({ facts: {}, evidence: [], priorities: { ...DEFAULT_WEIGHTS }, prioritiesStated: false });
