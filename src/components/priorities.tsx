"use client";
import { useEffect, useRef, useState } from "react";
import { PRIORITIES, type Weights } from "@/core/types";
import { LABELS } from "@/core/profile";
import { COMPONENT_LABELS, componentWeights } from "@/core/match";
import { backend } from "@/lib/backend";
import { useApp } from "@/lib/app";
import { Btn } from "./ui";
const HINT: Record<keyof Weights, string> = { money: "Pay and earning power", passion: "Work that pulls you in", stability: "Security you can plan around", growth: "Learning and moving up", flexibility: "Time and place on your terms", creativity: "Making original things", recognition: "Being known for it", impact: "Leaving things better" };
/** Moving a slider re-ranks at once in the browser, then saves in the background. */
export function Priorities({ compact }: { compact?: boolean }) {
  const { state, set, profile, toast } = useApp(); const timer = useRef<ReturnType<typeof setTimeout>>(undefined), latest = useRef(state); latest.current = state; const [first] = useState(profile.priorities); const w = componentWeights(profile.priorities, profile.facts.aiConcern);
  useEffect(() => () => clearTimeout(timer.current), []);
  const save = (priorities: Partial<Weights>) => { set({ ...latest.current, inputs: { ...latest.current.inputs, priorities: { ...latest.current.inputs.priorities, ...priorities } } }); clearTimeout(timer.current); timer.current = setTimeout(() => { backend.changeProfile({ patch: { priorities: latest.current.inputs.priorities } }).catch((e) => toast(e.message, true)); }, 600); };
  const moved = PRIORITIES.some((k) => profile.priorities[k] !== first[k]);
  return <div><div className={`grid gap-x-10 gap-y-3 ${compact ? "" : "sm:grid-cols-2"}`}>{PRIORITIES.map((k) => <div key={k}><div className="flex items-baseline justify-between gap-3"><label htmlFor={`p-${k}`} className="text-[15.5px] font-semibold">{LABELS.pri[k]}</label><span className="text-[14px] tabular-nums text-mute">{profile.priorities[k]}</span></div><input id={`p-${k}`} type="range" min={0} max={100} step={5} value={profile.priorities[k]} aria-describedby={`h-${k}`} style={{ "--v": `${profile.priorities[k]}%` } as React.CSSProperties} onChange={(e) => save({ [k]: +e.target.value })} /><p id={`h-${k}`} className="-mt-1.5 text-[13.5px] text-mute">{HINT[k]}</p></div>)}</div>
    <div className="mt-6"><p className="text-[14.5px] font-semibold">What counts right now</p><div className="mt-2 flex h-3 gap-0.5 overflow-hidden rounded-sm" role="img" aria-label={Object.entries(w).map(([k, x]) => `${COMPONENT_LABELS[k as never]} ${Math.round(x)}%`).join(", ")}>{Object.entries(w).sort((a, b) => b[1] - a[1]).map(([k, x], i) => <div key={k} style={{ width: `${x}%`, background: `color-mix(in oklab, #7a5cff ${100 - i * 9}%, #2c3265)` }} className="transition-[width] duration-500" />)}</div><p className="mt-2 text-[14px] text-mute">{Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, x]) => `${COMPONENT_LABELS[k as never]} ${Math.round(x)}%`).join(", ")}, and eight smaller parts</p></div>
    {moved && <Btn kind="quiet" className="mt-2 !px-0" onClick={() => save(first)}>Undo these changes</Btn>}</div>;
}
