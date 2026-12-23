"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { Mark } from "@/components/rose";
import { Btn, Gate, Magnetic } from "@/components/ui";
import { useApp } from "@/lib/app";

export function Onboarding() {
  const { state, run, ensureUser } = useApp(); const router = useRouter(); const [busy, setBusy] = useState(false); const active = state.assessment?.status === "active" && state.assessment.answers.length > 0;
  const go = async (fresh: boolean) => { setBusy(true); if ((await ensureUser()) && (!fresh || (await run((b) => b.startAssessment())))) router.push("/assessment"); else setBusy(false); };
  return <Gate><div className="relative min-h-dvh overflow-hidden"><div className="aurora" /><div className="wrap relative flex min-h-dvh flex-col pb-10 pt-[calc(24px+env(safe-area-inset-top))]"><div className="flex items-center justify-between"><Link href="/" aria-label="Unfold, home" className="flex items-center gap-2.5 text-paper no-underline"><Mark /><span className="font-display text-xl font-semibold">Unfold</span></Link><Link href="/" aria-label="Close" className="grid h-11 w-11 place-items-center text-paper"><X /></Link></div>
    <div className="my-auto grid gap-12 py-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20"><div><h1 className="text-[38px] md:text-[60px]">{active ? "You were part way through" : "How would you like to begin?"}</h1><p className="mt-5 max-w-lg text-[17px] text-mute">{active ? `${state.assessment!.answers.length} answers are saved. Carry on, or start again.` : "Answer a few situations, or just talk. You can do both. They feed the same profile."}</p>
      <div className="mt-9 grid gap-3.5 sm:max-w-md"><Magnetic><Btn disabled={busy} onClick={() => go(!active && !!state.assessment?.answers.length)} className="!min-h-[60px] w-full !justify-between !px-7 text-[17px]">{active ? "Carry on" : "Answer situations, about 6 minutes"}<ArrowRight size={20} /></Btn></Magnetic>{active && <Btn kind="ghost" disabled={busy} onClick={() => go(true)} className="!min-h-[56px] w-full">Start again</Btn>}<Link href="/conversation" className="btn btn-ghost !min-h-[60px] !justify-between !px-7 text-[17px]">Talk it through instead<ArrowRight size={20} /></Link></div></div>
      <ul className="m-0 grid list-none content-center gap-6 p-0 text-[16px]">{[["12 to 18 questions", "They change as you answer. When we know enough, we stop."], ["Skip or change anything", "Every answer saves as you go, and you can go back."], ["What we keep", "Your answers and what we read into them. Nothing is sold. You can delete all of it from Settings."], ["What this is not", "It is not a clinical or psychological test. It helps you think, and you decide."]].map(([a, b]) => <li key={a}><h2 className="text-[18px]">{a}</h2><p className="mt-1 max-w-sm text-mute">{b}</p></li>)}</ul></div></div></div></Gate>;
}
