"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bookmark, Compass as CompassIcon, History, LayoutDashboard, Library, Map, Menu, MessageCircle, Scale, Settings, ShieldCheck, SlidersHorizontal, Sparkles, UserRound, X } from "lucide-react";
import { useApp } from "@/lib/app";
import { Mark } from "./rose";

const MAIN = [["/careers", "Careers"], ["/compare", "Compare"], ["/simulator", "What if"], ["/ai-outlook", "AI outlook"], ["/consultant", "Consultant"]] as const;
const MORE = [["/results", "Your results", Sparkles], ["/dna", "Career DNA", CompassIcon], ["/roadmap", "Roadmap", Map], ["/compare", "Compare", Scale], ["/ai-outlook", "AI outlook", ShieldCheck], ["/simulator", "What if", SlidersHorizontal], ["/saved", "Saved", Bookmark], ["/history", "History", History], ["/profile", "Profile", UserRound], ["/settings", "Settings and privacy", Settings]] as const;

/** One soft light that follows the pointer, or appears under a finger. It only runs while something moves. */
function Ambient() {
  const ref = useRef<HTMLDivElement>(null); const { calm } = useApp();
  useEffect(() => {
    if (calm) return; let f = 0, x = innerWidth / 2, y = 200, tx = x, ty = y; const step = () => { x += (tx - x) * 0.12; y += (ty - y) * 0.12; if (ref.current) ref.current.style.transform = `translate3d(${x}px, ${y}px, 0)`; f = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(step) : 0; };
    const move = (e: PointerEvent) => { tx = e.clientX; ty = e.clientY; if (ref.current) ref.current.style.opacity = "1"; if (e.type === "pointerdown" && e.pointerType !== "mouse") { x = tx; y = ty; } if (!f) f = requestAnimationFrame(step); }; const off = (e: PointerEvent) => { if (e.pointerType !== "mouse" && ref.current) ref.current.style.opacity = "0"; };
    const ripple = (e: PointerEvent) => { const el = (e.target as Element).closest?.<HTMLElement>(".btn, .chip, .opt"); if (!el || (el as HTMLButtonElement).disabled) return; const b = el.getBoundingClientRect(), s = document.createElement("span"), d = Math.hypot(b.width, b.height) * 2; s.className = "ripple"; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - b.left}px;top:${e.clientY - b.top}px`; el.append(s); setTimeout(() => s.remove(), 700); };
    const o = { passive: true } as const; addEventListener("pointermove", move, o); addEventListener("pointerdown", move, o); addEventListener("pointerdown", ripple, o); addEventListener("pointerup", off, o); addEventListener("pointercancel", off, o);
    return () => { cancelAnimationFrame(f); removeEventListener("pointermove", move); removeEventListener("pointerdown", move); removeEventListener("pointerdown", ripple); removeEventListener("pointerup", off); removeEventListener("pointercancel", off); };
  }, [calm]);
  return <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden><div ref={ref} className="absolute -left-[280px] -top-[280px] h-[560px] w-[560px] opacity-0 transition-opacity duration-700" style={{ background: "radial-gradient(circle, #7a5cff24, transparent 62%)" }} /></div>;
}

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(); const { state, known } = useApp(); const [more, setMore] = useState(false), [solid, setSolid] = useState(false); const immersive = path === "/assessment" || path === "/onboarding"; const guest = !state.user || state.user.guest;
  useEffect(() => { setMore(false); }, [path]); useEffect(() => { const f = () => setSolid(scrollY > 24); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  useEffect(() => { if (!more) return; const f = (e: KeyboardEvent) => e.key === "Escape" && setMore(false); addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [more]);
  const is = (h: string) => path === h || path.startsWith(`${h}/`);
  const tabs = [[known ? "/dashboard" : "/", known ? "Home" : "Start", LayoutDashboard], ["/careers", "Careers", Library], [known ? "/results" : "/onboarding", known ? "Matches" : "Assess", CompassIcon], ["/consultant", "Ask", MessageCircle]] as const;
  return (
    <>
      <a href="#main" className="btn btn-paper fixed left-4 top-3 z-[90] -translate-y-24 focus:translate-y-0">Skip to content</a><Ambient />
      {!immersive && <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${solid ? "bg-[#070919e8] backdrop-blur-md" : ""}`}>
        <div className="wrap flex h-[68px] items-center gap-7 md:h-20" style={{ marginTop: "env(safe-area-inset-top)" }}>
          <Link href="/" className="flex items-center gap-2.5 text-paper no-underline" aria-label="Unfold, home"><Mark size={30} /><span className="font-display text-[21px] font-semibold tracking-tight">Unfold</span></Link>
          <nav aria-label="Main" className="ml-auto hidden items-center gap-1 lg:flex">{MAIN.map(([h, t]) => <Link key={h} href={h} aria-current={is(h) ? "page" : undefined} className={`rounded-md px-3.5 py-2.5 text-[15px] font-semibold no-underline transition-colors hover:text-paper ${is(h) ? "text-paper" : "text-mute"}`}>{t}</Link>)}</nav>
          <div className="ml-auto flex items-center gap-2 lg:ml-2">
            {guest && <Link href="/login" className="btn btn-quiet hidden sm:inline-flex">Log in</Link>}<Link href={known ? "/dashboard" : "/onboarding"} className="btn btn-ghost !min-h-[44px] max-sm:hidden">{known ? "Dashboard" : "Start assessment"}</Link>
            <button type="button" onClick={() => setMore(true)} aria-expanded={more} aria-haspopup="dialog" className="grid h-11 w-11 place-items-center rounded-full border-0 bg-transparent" aria-label="Open menu"><Menu size={23} strokeWidth={1.7} /></button>
          </div>
        </div>
      </header>}
      <motion.main id="main" key={path} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.2, 0.9, 0.25, 1] }} className="relative z-10">{children}</motion.main>
      {!immersive && <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 bg-[#0b0e25f2] pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_0_#c9beff24] backdrop-blur-md lg:hidden">{tabs.map(([h, t, I]) => <Link key={t} href={h} aria-current={path === h ? "page" : undefined} className={`flex h-[62px] flex-col items-center justify-center gap-1 text-[13px] font-semibold no-underline ${path === h ? "text-paper" : "text-mute"}`}><I size={21} strokeWidth={1.7} className={path === h ? "text-cyan" : ""} />{t}</Link>)}<button type="button" onClick={() => setMore(true)} aria-expanded={more} className="flex h-[62px] flex-col items-center justify-center gap-1 border-0 bg-transparent text-[13px] font-semibold text-mute"><Menu size={21} strokeWidth={1.7} />More</button></nav>}
      {more && <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Menu"><button type="button" aria-label="Close menu" className="absolute inset-0 border-0 bg-[#04050fcc]" onClick={() => setMore(false)} />
        <motion.div drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.5 }} onDragEnd={(_, i) => { if (i.offset.y > 90 || i.velocity.y > 600) setMore(false); }} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", damping: 28, stiffness: 300 }} className="plane raised absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-auto px-5 pb-[calc(24px+env(safe-area-inset-bottom))] pt-4 sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-5 sm:w-[380px]">
          <div className="mb-2 flex items-center justify-between"><span className="font-display text-lg font-semibold">{state.user?.name ? `Hello, ${state.user.name}` : "Menu"}</span><button type="button" autoFocus onClick={() => setMore(false)} aria-label="Close menu" className="mr-4 grid h-11 w-11 place-items-center rounded-full border-0 bg-transparent"><X size={22} /></button></div>
          <ul className="m-0 grid list-none gap-0.5 p-0">{MORE.map(([h, t, I]) => <li key={h}><Link href={h} onClick={() => setMore(false)} className={`flex min-h-[48px] items-center gap-3.5 rounded-lg px-2 text-[16px] font-semibold no-underline hover:bg-white/5 ${is(h) ? "text-cyan" : "text-paper"}`}><I size={20} strokeWidth={1.6} />{t}</Link></li>)}</ul>
          {guest && <div className="mt-4 grid grid-cols-2 gap-3"><Link href="/signup" onClick={() => setMore(false)} className="btn btn-main">Sign up</Link><Link href="/login" onClick={() => setMore(false)} className="btn btn-ghost">Log in</Link></div>}
        </motion.div></div>}
      {!immersive && <footer className="relative z-10 border-0 bg-char pb-[calc(96px+env(safe-area-inset-bottom))] pt-14 lg:pb-14"><div className="wrap grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div><div className="flex items-center gap-2.5"><Mark size={26} /><span className="font-display text-lg font-semibold">Unfold</span></div><p className="mt-4 max-w-sm text-[15px] text-mute">Guidance for thinking about work. It is not a psychological test, a job offer, or financial advice, and match scores are not guarantees.</p></div>
        {[["Discover", [["/onboarding", "Take the assessment"], ["/conversation", "Talk it through"], ["/careers", "Career library"], ["/compare", "Compare careers"], ["/ai-outlook", "Careers and AI"]]], ["You", [["/dashboard", "Dashboard"], ["/roadmap", "Roadmap"], ["/profile", "Profile"], ["/settings", "Privacy controls"]]]].map(([t, l]) => <nav key={t as string} aria-label={t as string}><h2 className="text-base">{t as string}</h2><ul className="m-0 mt-3 list-none p-0">{(l as string[][]).map(([h, x]) => <li key={h}><Link href={h} className="inline-flex min-h-[40px] items-center text-[15px] text-mute no-underline hover:text-paper">{x}</Link></li>)}</ul></nav>)}
      </div></footer>}
    </>
  );
}
