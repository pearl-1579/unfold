import { ABILITIES, DIRECTIONS, FRICTIONS, STYLES, type Career, type Friction, type SkillLevel } from "../core/types";
import { SKILL_BY_ID } from "./skills";

export interface Raw {
  what: string; days: string; downs: string; dir: string; abl: string; sty: string; env: string; fr: string; pay: number;
  edu: [number, number, boolean, string]; m: [number, number]; diff: number; sk: string; entry: string; path: string; routes: string; certs: string; proj: string;
  codes: [string | undefined, string?, string?, string?]; us?: [number, string, boolean?]; emerging?: boolean;
}
const ENV = ["stability", "growth", "flexibility", "creativity", "recognition", "impact", "balance", "remote", "calm"] as const;
const digits = <K extends string>(keys: readonly K[], str: string, what: string) => {
  if (str.length !== keys.length || /\D/.test(str)) throw new Error(`${what}: expected ${keys.length} digits, got "${str}"`);
  return Object.fromEntries(keys.map((k, i) => [k, Number(str[i]) / 9])) as Record<K, number>;
};
const list = (s: string) => s.split("|");
const tagged = (s: string) => s.split(" ").filter(Boolean).map((t) => [t.slice(0, -1), Number(t.slice(-1))] as const);

/** Expands the compact authoring format into a typed career, and fails loudly on a typo. */
export function c(slug: string, title: string, industry: string, aka: string, r: Raw): Career {
  const skills = tagged(r.sk).map(([id, level]) => {
    if (!SKILL_BY_ID[id]) throw new Error(`${slug}: unknown skill ${id}`);
    return { id, level: level as SkillLevel };
  });
  const friction = Object.fromEntries(tagged(r.fr).map(([id, n]) => {
    if (!(FRICTIONS as readonly string[]).includes(id)) throw new Error(`${slug}: unknown friction ${id}`);
    return [id, n];
  })) as Partial<Record<Friction, number>>;
  return {
    slug, title, industry, aka: list(aka), what: r.what, days: list(r.days), downs: list(r.downs),
    dir: digits(DIRECTIONS, r.dir, slug), abl: digits(ABILITIES, r.abl, slug), sty: digits(STYLES, r.sty, slug), env: digits(ENV, r.env, slug),
    friction, payLevel: r.pay, edu: { usual: r.edu[0], floor: r.edu[1], gated: r.edu[2], text: r.edu[3] }, months: r.m, difficulty: r.diff, skills,
    entry: list(r.entry), path: list(r.path), routes: list(r.routes), certs: list(r.certs), projects: list(r.proj),
    codes: { US: r.codes[0], CA: r.codes[1], GB: r.codes[2], AU: r.codes[3] },
    usOutlook: r.us && { growth: r.us[0], title: r.us[1], proxy: r.us[2] }, pay: {}, emerging: r.emerging,
  };
}
