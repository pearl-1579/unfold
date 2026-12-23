"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Bookmark } from "lucide-react";
import { ICONS } from "./icons";
import { useApp } from "@/lib/app";
import type { Match } from "@/core/types";
import type { LocalCareer } from "@/data/countries";
import { money } from "@/data/countries";
import { BADGES, careerBearing } from "@/core/match";
import type { BadgeId } from "@/core/types";

export function Icon({ name, size = 22, className }: { name?: string; size?: number; className?: string }) {
  const I = ICONS[name ?? "Circle"] ?? ICONS.Circle; return <I size={size} strokeWidth={1.6} aria-hidden className={className} />;
}
/** Pulls gently towards a mouse. Touch and reduced motion get an ordinary button. */
export function Magnetic({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null); const { calm } = useApp();
  const move = (e: React.PointerEvent) => { if (calm || e.pointerType !== "mouse" || !ref.current) return; const b = ref.current.getBoundingClientRect(); ref.current.style.transform = `translate(${(e.clientX - b.left - b.width / 2) * 0.18}px, ${(e.clientY - b.top - b.height / 2) * 0.28}px)`; };
  return <div ref={ref} onPointerMove={move} onPointerLeave={() => { if (ref.current) ref.current.style.transform = ""; }} className={`inline-block transition-transform duration-300 ease-out ${className}`}>{children}</div>;
}
export function Tilt({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null); const { calm } = useApp();
  const move = (e: React.PointerEvent) => { const el = ref.current; if (!el || calm) return; const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height; el.style.setProperty("--mx", `${x * 100}%`); el.style.setProperty("--my", `${y * 100}%`); if (e.pointerType === "mouse") el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 5}deg) rotateY(${(x - 0.5) * 6}deg)`; else el.classList.add("touch"); };
  const end = () => { const el = ref.current; if (el) { el.style.transform = ""; el.classList.remove("touch"); } };
  return <div ref={ref} onPointerMove={move} onPointerDown={move} onPointerLeave={end} onPointerUp={end} onPointerCancel={end} className={`tilt relative h-full transition-transform duration-300 ease-out ${className}`}>{children}</div>;
}
export function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = ref.current; if (!el) return; const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add("in"); o.disconnect(); } }, { rootMargin: "0px 0px -8% 0px" }); o.observe(el); return () => o.disconnect(); }, []);
  return <div ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}
export function Count({ to, className }: { to: number; className?: string }) {
  const [n, setN] = useState(to); const { calm } = useApp(); const from = useRef(0);
  useEffect(() => { if (calm) { setN(to); return; } let f = 0; const a = from.current, t0 = performance.now(); const tick = (t: number) => { const k = Math.min(1, (t - t0) / 700); setN(Math.round(a + (to - a) * (1 - (1 - k) ** 3))); if (k < 1) f = requestAnimationFrame(tick); else from.current = to; }; f = requestAnimationFrame(tick); return () => { cancelAnimationFrame(f); from.current = to; }; }, [to, calm]);
  return <span className={`tabular-nums ${className ?? ""}`}>{n}</span>;
}
export const Bar = ({ value, tone = "bg-violet", label }: { value: number; tone?: string; label?: string }) => <div className="h-1.5 w-full rounded-sm bg-[#2c3265]" role="img" aria-label={label ?? `${Math.round(value * 100)} of 100`}><div className={`h-full rounded-sm ${tone} transition-[width] duration-700`} style={{ width: `${Math.max(2, Math.min(100, value * 100))}%` }} /></div>;
export const Btn = ({ kind = "main", className = "", ...p }: ComponentProps<"button"> & { kind?: "main" | "ghost" | "quiet" | "paper" | "danger" }) => <button type="button" className={`btn btn-${kind} ${className}`} {...p} />;
export const LinkBtn = ({ kind = "main", className = "", ...p }: ComponentProps<typeof Link> & { kind?: "main" | "ghost" | "quiet" | "paper" }) => <Link className={`btn btn-${kind} ${className}`} {...p} />;
export const Page = ({ title, lead, children, aside }: { title: string; lead?: ReactNode; children: ReactNode; aside?: ReactNode }) => <div className="wrap pt-24 pb-32 md:pt-36"><header className="mb-9 flex flex-wrap items-end justify-between gap-6 md:mb-12"><div className="max-w-3xl"><h1 className="text-[34px] md:text-[54px]">{title}</h1>{lead && <p className="mt-4 max-w-2xl text-[17px] text-mute">{lead}</p>}</div>{aside}</header>{children}</div>;
export const Empty = ({ title, children, action }: { title: string; children: ReactNode; action: ReactNode }) => <div className="plane px-6 py-12 text-center md:py-16"><h2 className="text-2xl md:text-3xl">{title}</h2><p className="mx-auto mt-3 max-w-md text-mute">{children}</p><div className="mt-7 flex flex-wrap justify-center gap-3">{action}</div></div>;
export const Loading = () => <div className="wrap pt-32 pb-24" aria-busy="true" aria-label="Loading"><div className="skel h-12 w-2/3 max-w-lg" /><div className="skel mt-5 h-5 w-1/2 max-w-md" /><div className="mt-12 grid gap-5 md:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skel h-56" />)}</div></div>;
/** Shows the page once data is here, a way back if it is not, and an invitation if a profile is needed first. */
export function Gate({ children, need }: { children: ReactNode; need?: "profile" }) {
  const { ready, error, retry, known } = useApp();
  if (error) return <Page title="We could not load your data"><Empty title="Try again" action={<Btn onClick={retry}>Reload</Btn>}>{error}</Empty></Page>;
  if (!ready) return <Loading />;
  if (need && !known) return <Page title="This page needs to know you a little"><Empty title="Start with a few questions" action={<><LinkBtn href="/onboarding">Start the assessment</LinkBtn><LinkBtn kind="ghost" href="/conversation">Talk instead</LinkBtn></>}>It takes about six minutes. You can also just talk, and we will work it out from what you say.</Empty></Page>;
  return <>{children}</>;
}
export const Badge = ({ id }: { id: BadgeId }) => <span className="tag" title={BADGES[id].why}>{BADGES[id].label}</span>;
export function SaveBtn({ slug, label }: { slug: string; label?: boolean }) { const { state, toggleSave } = useApp(); const on = state.saved.includes(slug); return <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleSave(slug); }} aria-pressed={on} aria-label={on ? "Remove from saved" : "Save this career"} className={`${label ? "btn btn-ghost" : "grid h-11 w-11 place-items-center rounded-full border-0 bg-transparent"} ${on ? "text-cyan" : "text-lav"}`}><Bookmark size={21} strokeWidth={1.7} fill={on ? "currentColor" : "none"} />{label && (on ? "Saved" : "Save")}</button>; }
export const payText = (c: LocalCareer, pack: Parameters<typeof money>[1]) => (c.localPay ? money(c.localPay.mid, pack) : ["Lower pay", "Modest pay", "Mid-range pay", "Good pay", "High pay"][c.localPayLevel - 1]);
export const payBasis = (c: LocalCareer) => (c.localPay ? { "official-median": "official median", "official-going-rate": "official going rate", "official-scale": "NHS scale", "market-range": "market range, unofficial" }[c.localPay.kind] : "our estimate");
export function Needle({ c, size = 40 }: { c: LocalCareer; size?: number }) { const a = careerBearing(c).angle; return <svg viewBox="-20 -20 40 40" width={size} height={size} aria-hidden="true"><circle r="18" fill="none" stroke="#C9BEFF" strokeOpacity=".3" /><g transform={`rotate(${a})`}><path d="M0 0 L-5 -4 L0 -16 Z" fill="#CFC5FF" /><path d="M0 0 L5 -4 L0 -16 Z" fill="#6246E4" /></g><circle r="1.8" fill="#F6F1EA" /></svg>; }
export function ScoreRing({ m, size = 92 }: { m: Match; size?: number }) {
  const r = 42, C = 2 * Math.PI * r; return <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Match ${m.score} of 100, likely between ${m.low} and ${m.high}`}><svg viewBox="0 0 100 100" className="-rotate-90"><circle cx="50" cy="50" r={r} fill="none" stroke="#2C3265" strokeWidth="6" /><circle cx="50" cy="50" r={r} fill="none" stroke="#C9BEFF" strokeOpacity=".35" strokeWidth="6" strokeDasharray={`${((m.high - m.low) / 100) * C} ${C}`} strokeDashoffset={(-m.low / 100) * C} /><circle cx="50" cy="50" r={r} fill="none" stroke="#7A5CFF" strokeWidth="6" strokeLinecap="butt" strokeDasharray={`${(m.score / 100) * C} ${C}`} className="transition-[stroke-dasharray] duration-700" /></svg><span className="absolute inset-0 grid place-items-center font-display text-[26px] font-semibold"><Count to={m.score} /></span></div>;
}
/** One dialog for the whole site: focus moves in, Escape closes, focus returns. */
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose(): void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null); useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} className="m-auto w-[min(560px,calc(100%-32px))] max-h-[86dvh] overflow-auto border-0 bg-transparent p-0 text-paper backdrop:bg-[#04050fcc] backdrop:backdrop-blur-sm"><div className="plane raised p-6 md:p-8"><h2 className="pr-8 text-2xl">{title}</h2><div className="mt-4">{open && children}</div></div></dialog>;
}
