"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Rose } from "@/components/rose";
import { Btn, Gate } from "@/components/ui";
import { loginSchema, signupSchema } from "@/core/app-state";
import { ApiError, backend, PREVIEW } from "@/lib/backend";
import { useApp } from "@/lib/app";

export function Auth({ mode }: { mode: "login" | "signup" }) {
  const { set, toast, state, known } = useApp(); const router = useRouter(); const [busy, setBusy] = useState(false), [err, setErr] = useState<{ field?: string; text: string } | null>(null), [show, setShow] = useState(false); const up = mode === "signup";
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; const r = (up ? signupSchema : loginSchema).safeParse({ ...f, name: f.name || undefined }); if (!r.success) { const i = r.error.issues[0]; setErr({ field: String(i.path[0]), text: i.message }); return; }
    setBusy(true); setErr(null); try { set(await (up ? backend.signup(r.data) : backend.login(r.data))); toast(up ? "Your account is ready" : "Welcome back"); router.push(up && !known ? "/onboarding" : "/dashboard"); } catch (x) { setErr({ field: x instanceof ApiError ? x.field : undefined, text: x instanceof Error ? x.message : "Try again." }); } finally { setBusy(false); }
  };
  const F = (name: string, label: string, type: string, auto: string, hint?: string) => <div><label htmlFor={name} className="mb-1.5 block text-[15px] font-semibold">{label}</label><input id={name} name={name} type={type} autoComplete={auto} className="field" aria-invalid={err?.field === name} aria-describedby={err?.field === name ? "err" : hint ? `${name}-h` : undefined} />{hint && <p id={`${name}-h`} className="mt-1.5 text-[14px] text-mute">{hint}</p>}{err?.field === name && <p id="err" role="alert" className="mt-1.5 text-[14.5px] font-semibold text-warn">{err.text}</p>}</div>;
  return <Gate><div className="wrap grid min-h-[86dvh] items-center gap-12 pb-24 pt-28 lg:grid-cols-2">
    <div className="mx-auto w-full max-w-md"><h1 className="text-[36px] md:text-[46px]">{up ? "Keep what you find" : "Welcome back"}</h1><p className="mt-3 text-mute">{up ? (known ? "Your answers and matches come with you." : "An account keeps your answers, matches and roadmap on every device.") : "Log in to pick up where you left off."}</p>
      {PREVIEW ? <div className="plane mt-7 p-6"><p>Accounts are switched off in this preview, because it has no server. Everything you do here stays in this browser. The full app has real sign up and log in.</p><Btn className="mt-5" onClick={() => router.push(known ? "/dashboard" : "/onboarding")}>Continue without an account</Btn></div> :
      state.user && !state.user.guest ? <div className="plane mt-7 p-6"><p>You are logged in as {state.user.email}.</p><Link href="/dashboard" className="btn btn-main mt-5">Go to dashboard</Link></div> :
      <form onSubmit={submit} noValidate className="mt-8 grid gap-5">{up && F("name", "Name (optional)", "text", "name")}{F("email", "Email", "email", "email")}{F("password", "Password", show ? "text" : "password", up ? "new-password" : "current-password", up ? "At least 10 characters." : undefined)}<label className="flex min-h-[44px] items-center gap-3 text-[15px]"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="h-5 w-5 accent-[#7a5cff]" />Show password</label>
        {err && !err.field && <p role="alert" className="text-[15px] font-semibold text-warn">{err.text}</p>}<Btn type="submit" disabled={busy}>{busy ? "One moment" : up ? "Create account" : "Log in"}</Btn><p className="text-[15px] text-mute">{up ? "Already have an account? " : "New here? "}<Link href={up ? "/login" : "/signup"} className="font-semibold text-lav">{up ? "Log in" : "Create an account"}</Link></p></form>}</div>
    <div className="hidden justify-center lg:flex"><Rose values={{ investigate: 0.9, analyse: 0.5, build: 0.75, make: 0.45, organise: 0.8, lead: 0.55, support: 0.95, create: 0.7 }} size={460} labels={false} /></div>
  </div></Gate>;
}
