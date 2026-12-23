"use client";
import { useId, useState } from "react";
import { DIRECTIONS, type Direction } from "@/core/types";
import { LABELS } from "@/core/profile";

const P = (a: number, r: number) => { const t = ((a - 90) * Math.PI) / 180; return `${(Math.cos(t) * r).toFixed(2)},${(Math.sin(t) * r).toFixed(2)}`; };
/** Two triangles per petal, one lit and one in shade: the way a compass rose has always been drawn. */
function Petal({ i, v, r, hot, dim, delay, onClick, onHover, label }: { i: number; v: number; r: number; hot: boolean; dim: boolean; delay: number; onClick?: () => void; onHover?: (on: boolean) => void; label?: string }) {
  const L = r * (0.2 + 0.8 * v), s = Math.min(r * 0.21, L * 0.42), a = i * 45;
  return (
    <g transform={`rotate(${a})`} style={{ opacity: dim ? 0.45 : 1, transition: "opacity .25s" }} className={onClick ? "cursor-pointer" : ""} onClick={onClick} onPointerEnter={() => onHover?.(true)} onPointerLeave={() => onHover?.(false)} role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined} aria-label={label} onKeyDown={(e) => { if (onClick && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onClick(); } }}>
      <g className="petal" style={{ animationDelay: `${delay}ms` }}>
        <path style={{ transition: "d .5s cubic-bezier(.2,.9,.25,1)", d: `path("M0 0 L${-s} ${-s * 1.55} L0 ${-L} Z")` } as React.CSSProperties} d={`M0 0 L${-s} ${-s * 1.55} L0 ${-L} Z`} fill={hot ? "#B9F0F7" : "#CFC5FF"} />
        <path style={{ transition: "d .5s cubic-bezier(.2,.9,.25,1)", d: `path("M0 0 L${s} ${-s * 1.55} L0 ${-L} Z")` } as React.CSSProperties} d={`M0 0 L${s} ${-s * 1.55} L0 ${-L} Z`} fill={hot ? "#3C9DB0" : "#6246E4"} />
      </g>
      {onClick && <path d={`M0 0 L${-r * 0.34} ${-r * 0.8} L0 ${-r} L${r * 0.34} ${-r * 0.8} Z`} fill="transparent" />}
    </g>
  );
}

export function Rose({ values, size = 320, labels = true, angle, overlay, pick, onPick, className = "", animate = true }: { values: Record<Direction, number>; size?: number; labels?: boolean; angle?: number; overlay?: Record<Direction, number>; pick?: Direction | null; onPick?: (d: Direction) => void; className?: string; animate?: boolean }) {
  const [hover, setHover] = useState<Direction | null>(null); const id = useId(); const r = 100, on = pick ?? hover; const top = [...DIRECTIONS].sort((a, b) => values[b] - values[a])[0];
  const order = [1, 3, 5, 7, 0, 2, 4, 6];
  return (
    <svg viewBox={labels ? "-166 -132 332 264" : "-112 -112 224 224"} width={size} className={`max-w-full h-auto select-none ${animate ? "rose" : ""} ${className}`} role="img" aria-label={`Compass rose. ${[...DIRECTIONS].sort((a, b) => values[b] - values[a]).map((d) => `${LABELS.dir[d][0]} ${Math.round(values[d] * 100)}`).join(", ")}`}>
      <defs><radialGradient id={id}><stop offset="0" stopColor="#7A5CFF" stopOpacity=".34" /><stop offset="1" stopColor="#7A5CFF" stopOpacity="0" /></radialGradient></defs>
      <circle r="108" fill={`url(#${id})`} />
      {[0.4, 0.7, 1].map((k) => <circle key={k} r={r * k} fill="none" stroke="#C9BEFF" strokeOpacity={k === 1 ? 0.4 : 0.14} strokeWidth=".7" />)}
      {Array.from({ length: 72 }, (_, i) => <line key={i} x1="0" x2="0" y1={-r - 1.5} y2={-r - (i % 9 === 0 ? 7 : 3.5)} transform={`rotate(${i * 5})`} stroke="#C9BEFF" strokeOpacity={i % 9 === 0 ? 0.8 : 0.3} strokeWidth=".7" />)}
      {order.map((i, k) => { const d = DIRECTIONS[i]; return <Petal key={d} i={i} v={values[d]} r={r} hot={on ? on === d : d === top} dim={!!on && on !== d} delay={k * 70} label={`${LABELS.dir[d][0]}, ${Math.round(values[d] * 100)} of 100`} onHover={(x) => setHover(x ? d : null)} onClick={onPick && (() => onPick(d))} />; })}
      {overlay && <polygon points={DIRECTIONS.map((d, i) => P(i * 45, r * (0.2 + 0.8 * overlay[d]))).join(" ")} fill="#FFC58A" fillOpacity=".1" stroke="#FFC58A" strokeWidth="1.6" strokeLinejoin="round" />}
      {angle !== undefined && <g transform={`rotate(${angle})`} className="needle"><path d={`M0 ${-r - 2} l-5 -10 l5 3 l5 -3 Z`} fill="#F6F1EA" /></g>}
      <circle r="5" fill="#070919" stroke="#F6F1EA" strokeWidth="1.4" />
      {labels && DIRECTIONS.map((d, i) => { const t = ((i * 45 - 90) * Math.PI) / 180, x = Math.cos(t) * 117, y = Math.sin(t) * 117; return <text key={d} x={x} y={y + 3.6} textAnchor={Math.abs(x) < 20 ? "middle" : x > 0 ? "start" : "end"} fontSize="10.5" fontWeight={on === d || (!on && d === top) ? 700 : 500} fill={on === d || (!on && d === top) ? "#F6F1EA" : "#AAA9C6"} className={onPick ? "cursor-pointer" : ""} onClick={() => onPick?.(d)}>{LABELS.dir[d][0]}</text>; })}
    </svg>
  );
}
/** Progress as an opening rose. Each answered question lifts the petals a little further. */
export function RoseProgress({ value, size = 44 }: { value: number; size?: number }) {
  return (
    <svg viewBox="-52 -52 104 104" width={size} height={size} aria-hidden="true">
      <circle r="48" fill="none" stroke="#C9BEFF" strokeOpacity=".25" strokeWidth="1.5" />
      {DIRECTIONS.map((d, i) => { const v = Math.min(1, Math.max(0, value * 8 - i)); const L = 8 + 38 * v, s = 3 + 7 * v; return <g key={d} transform={`rotate(${i * 45})`} opacity={0.25 + 0.75 * v}><path d={`M0 0 L${-s} ${-s * 1.6} L0 ${-L} Z`} fill="#CFC5FF" /><path d={`M0 0 L${s} ${-s * 1.6} L0 ${-L} Z`} fill="#6246E4" /></g>; })}
    </svg>
  );
}
export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} aria-hidden="true">
      {[1, 3, 5, 7].map((i) => <g key={i} transform={`rotate(${i * 45})`}><path d="M0 0 L-9 -13 L0 -33 Z" fill="#8F78FF" /><path d="M0 0 L9 -13 L0 -33 Z" fill="#4C33C4" /></g>)}
      {[0, 2, 4, 6].map((i) => <g key={i} transform={`rotate(${i * 45})`}><path d="M0 0 L-9 -13 L0 -48 Z" fill="#F6F1EA" /><path d="M0 0 L9 -13 L0 -48 Z" fill="#A99AFF" /></g>)}
    </svg>
  );
}
