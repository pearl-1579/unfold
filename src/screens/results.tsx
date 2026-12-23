"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { ArrowRight, SlidersHorizontal } from "lucide-react";
import { Priorities } from "@/components/priorities";
import { Rose } from "@/components/rose";
import { Badge, Bar, Btn, Dialog, Gate, LinkBtn, Page, payBasis, payText, SaveBtn, ScoreRing, Tilt } from "@/components/ui";
import { monthsToReady, userBearing } from "@/core/match";
import { directions, LABELS } from "@/core/profile";
import { DIRECTIONS, type Direction, type Recommendation } from "@/core/types";
import { SKILL_BY_ID } from "@/data/skills";
import { aiOutlook, BANDS } from "@/data/ai-outlook";
import { useApp } from "@/lib/app";

export const level = (x: number) => ["Low", "Fair", "Good", "High", "Very high"][Math.min(4, Math.floor(x * 5))];
export function useRose() { const { profile } = useApp(); return useMemo(() => { const d = directions(profile); const values = Object.fromEntries(DIRECTIONS.map((k) => [k, d[k].value])) as Record<Direction, number>; const top = [...DIRECTIONS].sort((a, b) => values[b] - values[a]); return { values, top, angle: userBearing(profile).angle, scores: d }; }, [profile]); }

function MatchCard({ r, lead }: { r: Recommendation; lead?: boolean }) {
  const { bySlug, pack, profile } = useApp(); const c = bySlug.get(r.match.slug)!, m = r.match, t = monthsToReady(profile, c); const why = m.reasons[0]; const flag = m.flags[0], ai = aiOutlook(c);
  const facts: [string, string, number | null][] = [["Pay", payText(c, pack), c.localPayLevel / 5], ["Growth", level(c.env.growth), c.env.growth], ["Work-life balance", level(c.env.balance), c.env.balance], ["Getting in", ["Easy to start", "Fairly easy", "Moderate", "Hard", "Very hard"][c.difficulty - 1], null], ["Education", c.localEduLabel, null], ["Time to be ready", `${t.low} to ${t.high} months`, null]];
  return <Tilt><Link href={`/careers/${c.slug}`} className="plane block h-full p-5 text-paper no-underline md:p-7"><div className="sheen" />
    <div className="flex items-start gap-4 md:gap-6"><ScoreRing m={m} size={lead ? 108 : 84} /><div className="flex-1 pr-6"><h3 className={`font-display ${lead ? "text-[27px] md:text-[36px]" : "text-[21px] md:text-2xl"}`}>{c.title}</h3><p className="mt-1 text-[15px] text-mute">{c.industry}. Likely between {m.low} and {m.high}.</p>{r.badges.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{r.badges.map((b) => <Badge key={b} id={b} />)}</div>}</div></div>
    <p className="mt-5 max-w-2xl text-[16px]">{why ? why.text : m.parts.interest.note}{why?.evidence[0] && <span className="text-mute"> You said: “{why.evidence[0].quote.replace(/[“”]/g, "")}”.</span>}</p>
    <dl className={`m-0 mt-5 grid grid-cols-2 gap-x-6 gap-y-4 ${lead ? "md:grid-cols-3" : ""}`}>{facts.map(([k, v, b]) => <div key={k}><dt className="text-[14px] text-mute">{k}</dt><dd className="m-0 mt-0.5 text-[15.5px] font-semibold leading-snug">{v}{k === "Pay" && <span className="block text-[13.5px] font-normal text-mute">{payBasis(c)}</span>}</dd>{b !== null && <div className="mt-2"><Bar value={b} label={`${k}: ${v}`} /></div>}</div>)}</dl>
    <p className="mt-5 text-[14.5px] text-mute"><span className="font-semibold text-paper">Key skills:</span> {c.skills.filter((s) => s.level === 3).map((s) => SKILL_BY_ID[s.id].name).join(", ")}</p>
    <p className="mt-3 text-[14.5px] text-mute"><span className="font-semibold text-paper">Against AI:</span> {ai.startBand === ai.laterBand ? BANDS[ai.laterBand].short : `${BANDS[ai.laterBand].short} with experience, first jobs ${BANDS[ai.startBand].short}`}</p>
    {flag && <p className="mt-3 text-[14.5px] text-warn">{flag.text}</p>}<span className="mt-5 inline-flex items-center gap-2 text-[15px] font-semibold text-lav">See the full analysis <ArrowRight size={17} /></span></Link><div className="absolute bottom-3 right-3"><SaveBtn slug={c.slug} /></div></Tilt>;
}
export function Results() {
  const { recs, clarity, profile, pack, state } = useApp(); const { values, top, angle } = useRose(); const [tune, setTune] = useState(false); const router = useRouter(); const thin = clarity < 0.55; const partial = state.assessment?.status === "active";
  return <Gate need="profile"><section className="relative overflow-hidden"><div className="aurora opacity-80" /><div className="wrap relative grid items-center gap-8 pb-14 pt-28 lg:grid-cols-[1fr_0.95fr] lg:pt-32">
      <div><h1 className="text-[38px] md:text-[62px]">You are pulled towards {LABELS.doing[top[0]]} and {LABELS.doing[top[1]]}.</h1><p className="mt-5 max-w-xl text-[17px] text-[#cfcde4] md:text-[19px]">That means {LABELS.dir[top[0]][1]} and {LABELS.dir[top[1]][1]}. Weighed against what you need from life {pack.inName}, these careers fit best.</p>
        <div className="mt-6 max-w-md"><div className="flex justify-between text-[14.5px]"><span className="font-semibold">How clearly we see you</span><span className="tabular-nums text-mute">{Math.round(clarity * 100)} of 100</span></div><div className="mt-2"><Bar value={clarity} tone="bg-cyan" /></div><p className="mt-2 text-[14.5px] text-mute">{thin ? "There are gaps, so the ranges below are wide. A few more answers would narrow them." : "Enough for useful matches. The range on each score shows what we are still unsure about."}</p></div>
        <div className="mt-7 flex flex-wrap gap-3"><LinkBtn href="/dna" kind="ghost">Open your Career DNA</LinkBtn>{(thin || partial) && <LinkBtn href="/assessment">Answer more questions</LinkBtn>}</div></div>
      <div className="flex justify-center"><Rose values={values} angle={angle} size={540} onPick={() => router.push("/dna")} /></div></div></section>
    <div className="wrap grid gap-10 pb-32 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-14"><section aria-label="Your matches"><div className="mb-6 flex items-end justify-between gap-4"><h2 className="text-[30px] md:text-[40px]">Your matches</h2><Btn kind="ghost" className="lg:hidden" onClick={() => setTune(true)}><SlidersHorizontal size={18} />Priorities</Btn></div>
      <div className="grid gap-5 md:grid-cols-2"><AnimatePresence initial={false} mode="popLayout">{recs.map((r, i) => <motion.div key={r.match.slug} layout="position" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ type: "spring", damping: 28, stiffness: 220 }} className={i === 0 ? "md:col-span-2" : ""}><MatchCard r={r} lead={i === 0} /></motion.div>)}</AnimatePresence></div>
      <div className="mt-10 grid gap-3 sm:flex sm:flex-wrap"><LinkBtn href={`/compare?a=${recs[0]?.match.slug}&b=${recs[1]?.match.slug}`}>Compare your top two</LinkBtn><LinkBtn kind="ghost" href="/simulator">Ask “what if?”</LinkBtn><LinkBtn kind="ghost" href="/consultant">Question these results</LinkBtn></div>
      <p className="mt-8 max-w-2xl text-[14.5px] text-mute">Scores are guidance built from your answers and our career library. They are not a scientific measurement or a promise. {pack.payNote} {!profile.facts.country && "Tell us your country in your profile for local pay and rules."}</p></section>
      <aside className="max-lg:hidden"><div className="plane sticky top-24 max-h-[calc(100dvh-110px)] overflow-y-auto p-6"><h2 className="text-xl">What matters to you</h2><p className="mb-4 mt-1.5 text-[14.5px] text-mute">Move a slider. The matches re-rank as you go.</p><Priorities compact /></div></aside></div>
    <Dialog open={tune} onClose={() => setTune(false)} title="What matters to you"><p className="mb-4 text-mute">Your top three now: {recs.slice(0, 3).map((r) => r.match.slug.replace(/-/g, " ")).join(", ")}.</p><Priorities /><Btn className="mt-6 w-full" onClick={() => setTune(false)}>See my matches</Btn></Dialog></Gate>;
}
export { MatchCard, Page };
