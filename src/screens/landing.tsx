"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Compass } from "@/components/compass";
import { Rose } from "@/components/rose";
import { Btn, Icon, LinkBtn, Loading, Magnetic, Needle, payBasis, payText, Reveal } from "@/components/ui";
import { matchAll } from "@/core/match";
import { buildProfile, LABELS } from "@/core/profile";
import { DIRECTIONS, type Answer, type Country, type Direction, type Facts, type Weights } from "@/core/types";
import { COUNTRY_PACKS, localise } from "@/data/countries";
import { QUESTION_BY_ID } from "@/data/questions";
import { useApp } from "@/lib/app";
import { AiTeaser } from "./ai";
import { dimScore } from "@/core/profile";

const SAME: Answer[] = [{ questionId: "saturday", optionIds: ["rabbit", "friend", "create"] }, { questionId: "asked-for", optionIds: ["word", "calm", "ahead"] }, { questionId: "drained", optionIds: ["maths", "same"] }, { questionId: "unclear-brief", optionIds: ["research"] }];
const LIVES: { name: string; about: string; country: Country; facts: Facts; priorities: Partial<Weights> }[] = [
  { name: "Has to earn soon", about: "Finished a business degree in India. Family depends on the salary. No more study.", country: "IN", facts: { education: 4, field: "Business or finance", targetIncome: 2, startIncome: 1, dependants: "many", runwayMonths: 3, hoursPerWeek: 6, budget: 0, study: "none", remote: "any" }, priorities: { money: 92, stability: 80, passion: 40 } },
  { name: "Has time to retrain", about: "Working in Canada, some savings, open to another degree, wants work that matters.", country: "CA", facts: { education: 4, field: "Humanities or social science", targetIncome: 0, startIncome: 0, dependants: "none", runwayMonths: 60, hoursPerWeek: 12, budget: 2, study: "degree", remote: "any" }, priorities: { impact: 95, passion: 88, money: 25 } },
  { name: "Wants to work from anywhere", about: "In the UK, studied design, has five hours a week and wants freedom over title or salary.", country: "GB", facts: { education: 4, field: "Art or design", targetIncome: 1, startIncome: 0, dependants: "none", runwayMonths: 12, hoursPerWeek: 5, budget: 1, study: "short", remote: "remote", hoursShape: "flexible" }, priorities: { flexibility: 95, creativity: 84, recognition: 25 } },
];
function SameMind() {
  const { all } = useApp(); const [i, setI] = useState(0); const life = LIVES[i];
  const top = useMemo(() => { const p = buildProfile({ answers: SAME, extra: [], facts: { country: life.country, ...life.facts }, priorities: life.priorities }); const list = localise(all, life.country); return matchAll(p, list).slice(0, 4).map((m) => ({ m, c: list.find((c) => c.slug === m.slug)! })); }, [all, life]);
  const pack = COUNTRY_PACKS[life.country];
  return (
    <section className="bg-char py-20 md:py-32"><div className="wrap grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
      <Reveal><h2 className="text-[32px] md:text-[48px]">Three people. The same personality. Different answers.</h2><p className="mt-5 max-w-lg text-[17px] text-mute">These three gave identical answers about what they enjoy and do well. Only their lives differ. Pick one. The list beside it is calculated live by the same engine you will use.</p>
        <div className="mt-8 grid gap-2.5" role="radiogroup" aria-label="Choose a life">{LIVES.map((l, k) => <button key={l.name} type="button" role="radio" aria-checked={i === k} onClick={() => setI(k)} className={`plane opt overflow-hidden border-0 px-5 py-4 text-left ${i === k ? "[--fc:var(--color-violet)] [--fold:32px] [--p:#1b2150]" : ""}`}><span className="block font-display text-[17px] font-semibold">{l.name}</span><span className="mt-1 block text-[15px] text-mute">{l.about}</span></button>)}</div></Reveal>
      <div className="self-center"><ol className="m-0 grid list-none gap-3 p-0" aria-live="polite"><AnimatePresence mode="popLayout" initial={false}>{top.map(({ m, c }, k) => (
        <motion.li key={c.slug} layout initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ type: "spring", damping: 26, stiffness: 240, delay: k * 0.04 }}>
          <Link href={`/careers/${c.slug}`} className="plane flex items-center gap-4 px-5 py-4 text-paper no-underline md:gap-5 md:px-6 md:py-5"><Needle c={c} size={46} /><span className="flex-1"><span className="block font-display text-[18px] font-semibold leading-tight md:text-xl">{c.title}</span><span className="mt-1 block text-[14.5px] text-mute">{payText(c, pack)} {pack.inName}, {payBasis(c)}</span></span><span className="pr-3 font-display text-[28px] font-semibold tabular-nums">{m.score}</span></Link>
        </motion.li>))}</AnimatePresence></ol></div>
    </div></section>
  );
}
function TryOne() {
  const q = QUESTION_BY_ID["bad-tuesday"]; const [pick, setPick] = useState<string[]>([]); const heard = q.options!.filter((o) => pick.includes(o.id)).flatMap((o) => (o.signals ?? []).map(([d, v]) => ({ d, v }))); const values = useMemo(() => { const p = buildProfile({ answers: pick.length ? [{ questionId: q.id, optionIds: pick }] : [], extra: [], facts: {}, priorities: {} }); return Object.fromEntries(DIRECTIONS.map((d) => [d, dimScore(p, `dir.${d}`).value])) as Record<Direction, number>; }, [pick, q.id]);
  return (
    <section className="wrap py-20 md:py-32"><Reveal className="max-w-3xl"><h2 className="text-[32px] md:text-[48px]">Questions worth answering</h2><p className="mt-5 max-w-xl text-[17px] text-mute">No “are you creative?” Each question is a situation, and each answer tells us several things at once. Try this one.</p></Reveal>
      <div className="mt-10 grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16"><div><h3 className="text-2xl md:text-[28px]">{q.title}</h3><div className="mt-6 grid gap-2.5 sm:grid-cols-2">{q.options!.map((o) => { const on = pick.includes(o.id); return <button key={o.id} type="button" aria-pressed={on} onClick={() => setPick(on ? pick.filter((x) => x !== o.id) : [...pick, o.id].slice(-2))} className={`plane opt flex min-h-[76px] items-center gap-3.5 overflow-hidden border-0 px-4 py-3.5 text-left text-[15.5px] font-semibold leading-snug ${on ? "[--fc:var(--color-cyan)] [--fold:30px] [--p:#2a2370]" : ""}`}><Icon name={o.icon} className={on ? "text-cyan" : "text-lav"} />{o.label}</button>; })}</div></div>
        <div className="flex flex-col items-center"><Rose values={values} size={360} animate={false} /><p className="mt-4 min-h-[76px] max-w-sm text-center text-[15px] text-mute" aria-live="polite">{heard.length ? <>What that told us: {heard.slice(0, 4).map(({ d, v }, i) => { const [g, k] = d.split("."); const t = g === "avo" ? (v < 0.4 ? `you can handle ${LABELS.avo[k as never]}` : `steer away from ${LABELS.avo[k as never]}`) : g === "dir" ? `some pull towards ${LABELS.dir[k as Direction][1]}` : g === "abl" ? `${(LABELS.abl[k as never] as string).toLowerCase()} may be a strength` : (LABELS.sty[k as never] as string[])[v > 0.5 ? 1 : 0].toLowerCase(); return <span key={d + i}>{i ? ", " : ""}{t}</span>; })}.</> : "Pick an answer and watch the rose move. You see what we read into every answer, and you can correct it."}</p></div></div>
    </section>
  );
}
export function Landing() {
  const { ready, error, known } = useApp(); if (!ready && !error) return <Loading />;
  return (
    <>
      <section className="relative overflow-hidden"><div className="aurora" />
        <div className="wrap relative grid items-center gap-2 pb-16 pt-24 md:pb-24 lg:min-h-[94dvh] lg:grid-cols-[1.02fr_0.98fr] lg:gap-8 lg:pt-24">
          <div className="relative z-10 max-lg:order-2"><h1 className="text-[42px] leading-[1.03] sm:text-[58px] lg:text-[70px]">Discover the career where you truly belong.</h1><p className="mt-6 max-w-xl text-[17px] text-[#cfcde4] md:text-[19px]">An intelligent career companion that understands your strengths, ambitions, personality and priorities to uncover your best career paths.</p>
            <div className="mt-9 flex flex-wrap gap-3.5"><Magnetic className="max-sm:w-full"><LinkBtn href="/onboarding" className="!min-h-[56px] !px-7 text-[16.5px] max-sm:w-full">Start career assessment <ArrowRight size={19} /></LinkBtn></Magnetic><Magnetic className="max-sm:w-full"><LinkBtn kind="ghost" href="/conversation" className="!min-h-[56px] !px-7 text-[16.5px] max-sm:w-full"><MessageCircle size={19} />Talk to AI consultant</LinkBtn></Magnetic></div>
            <p className="mt-6 text-[15px] text-mute">About six minutes. No account needed. {known && <Link href="/dashboard" className="font-semibold text-lav">Go to your dashboard</Link>}</p></div>
          <div className="relative mx-auto w-full max-w-[400px] sm:max-w-[520px] lg:max-w-none max-lg:order-1 max-lg:-mb-2"><Compass /></div>
        </div></section>
      <SameMind /><TryOne /><AiTeaser />
      <section className="relative overflow-hidden bg-char py-20 md:py-32"><div className="wrap"><Reveal className="max-w-3xl"><h2 className="text-[32px] md:text-[48px]">What we will not do</h2></Reveal><div className="mt-12 grid gap-x-14 gap-y-10 md:grid-cols-2">{[
        ["Invent a salary", "Pay comes from official sources in your country where they exist, with the source and date beside it. Where there is no figure, we say so."],
        ["Hide the working", "Every score opens up. You see each part, how much it counted, and which of your answers moved it."],
        ["Decide who you are", "This is not a personality diagnosis. Everything we infer is marked as inferred, and one tap changes it."],
        ["Pretend one answer is right", "You get a range, not a verdict, plus the real downsides of each career and at least one path you may not have considered."]].map(([t, d], i) => <Reveal key={t} delay={i * 60}><h3 className="text-[22px]">{t}</h3><p className="mt-2.5 max-w-md text-mute">{d}</p></Reveal>)}</div></div></section>
      <section className="relative overflow-hidden py-24 text-center md:py-36"><div className="aurora opacity-70" /><Reveal className="wrap relative"><h2 className="mx-auto max-w-3xl text-[36px] md:text-[60px]">See what unfolds.</h2><div className="mt-9 flex flex-wrap justify-center gap-3.5"><Magnetic><LinkBtn kind="paper" href="/onboarding" className="!min-h-[56px] !px-8">Start career assessment</LinkBtn></Magnetic><LinkBtn kind="ghost" href="/careers" className="!min-h-[56px] !px-8">Browse careers first</LinkBtn></div></Reveal></section>
      {error && <div className="wrap pb-20"><div className="plane p-6"><p>{error}</p><Btn kind="ghost" className="mt-4" onClick={() => location.reload()}>Reload</Btn></div></div>}
    </>
  );
}
