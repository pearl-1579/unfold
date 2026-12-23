"use client";
import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useApp } from "@/lib/app";
import { careerBearing } from "@/core/match";
import type { Direction } from "@/core/types";
import { Rose } from "./rose";
const Scene = lazy(() => import("./compass-scene"));
class Catch extends Component<{ children: ReactNode; onFail(): void }, { bad: boolean }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true }; } componentDidCatch() { this.props.onFail(); } render() { return this.state.bad ? null : this.props.children; } }
const canRender = () => { try { const c = document.createElement("canvas"); return !!c.getContext("webgl2"); } catch { return false; } };
const STILL: Record<Direction, number> = { investigate: 1, analyse: 0.62, build: 0.92, make: 0.6, organise: 0.88, lead: 0.62, support: 0.94, create: 0.66 };
const PICKS = ["ux-designer", "founder", "data-scientist", "electrician", "data-analyst", "journalist", "registered-nurse", "chef", "civil-engineer", "accountant", "animator", "it-support", "event-planner", "counsellor", "research-scientist"];
/** The hero object. Real careers sit on the orbits, each at the bearing its work points to. Falls back to the drawn rose. */
export function Compass() {
  const { careers, calm } = useApp(); const box = useRef<HTMLDivElement>(null), labels = useRef<(HTMLDivElement | null)[]>([]); const [ok, setOk] = useState<boolean | null>(null), [shown, setShown] = useState(false), [visible, setVisible] = useState(true), [light, setLight] = useState(true);
  useEffect(() => { setLight(matchMedia("(pointer: coarse)").matches || innerWidth < 760 || (navigator.hardwareConcurrency ?? 8) <= 4); setOk(!new URLSearchParams(location.search).has("no3d") && canRender()); let on = true; const o = new IntersectionObserver(([e]) => { on = e.isIntersecting; setVisible(on && !document.hidden); }); if (box.current) o.observe(box.current); const h = () => setVisible(on && !document.hidden); document.addEventListener("visibilitychange", h); return () => { o.disconnect(); document.removeEventListener("visibilitychange", h); }; }, []);
  const nodes = useMemo(() => PICKS.flatMap((s, i) => { const c = careers.find((x) => x.slug === s); return c ? [{ title: c.title, angle: careerBearing(c).angle + (i % 2 ? 7 : -7), ring: i % 3 }] : []; }), [careers]);
  return (
    <div ref={box} className="relative aspect-square w-full" aria-label="A folded metal and glass compass rose. Careers orbit it, each in the direction its work points to." role="img">
      <div className={`absolute inset-0 grid place-items-center transition-opacity duration-700 ${shown ? "opacity-0" : "opacity-100"}`}><Rose values={STILL} size={420} labels={ok === false} animate={ok === false} className={ok === false ? "w-[84%]" : "w-[52%] opacity-40"} /></div>
      {ok && nodes.length > 0 && <Catch onFail={() => setOk(false)}><Suspense fallback={null}><div className={`absolute -inset-[17%] max-sm:-inset-[8%] transition-opacity duration-700 ${shown ? "opacity-100" : "opacity-0"}`}><Scene nodes={nodes} labels={labels} active={visible} calm={calm} light={light} onReady={() => setShown(true)} />
        {nodes.filter((_, i) => i % 3 === 0).map((n, i) => <div key={n.title} ref={(e) => { labels.current[i] = e; }} className="pointer-events-none absolute left-0 top-0 opacity-0 transition-opacity duration-300" aria-hidden><span className="ml-3 -mt-3 block whitespace-nowrap rounded-md bg-[#0a0d24b8] px-2.5 py-1 text-[13px] font-semibold text-paper shadow-[inset_0_0_0_1px_#c9beff33] backdrop-blur-sm">{n.title}</span></div>)}
      </div></Suspense></Catch>}
    </div>
  );
}
