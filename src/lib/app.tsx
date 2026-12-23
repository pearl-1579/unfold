"use client";
import { MotionConfig } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { emptyState, hasProfile, profileOf, type AppState } from "@/core/app-state";
import { matchAll, recommend } from "@/core/match";
import { clarity } from "@/core/profile";
import type { Career, Match, Profile, Recommendation } from "@/core/types";
import { COUNTRY_PACKS, localise, type CountryPack, type LocalCareer } from "@/data/countries";
import { ApiError, backend, type Backend } from "./backend";

interface App {
  ready: boolean; error: string | null; retry(): void; state: AppState; all: Career[]; careers: LocalCareer[]; bySlug: Map<string, LocalCareer>; pack: CountryPack;
  profile: Profile; known: boolean; clarity: number; matches: Match[]; matchOf(slug: string): Match | undefined; recs: Recommendation[];
  /** Runs a backend call, keeps the returned state, and shows a message if it fails. Resolves to false on failure. */
  run(fn: (b: Backend) => Promise<AppState>, done?: string): Promise<boolean>; ensureUser(): Promise<boolean>; toast(t: string, bad?: boolean): void; set(s: AppState): void; toggleSave(slug: string): void; calm: boolean;
}
const Ctx = createContext<App | null>(null);
export const useApp = () => { const c = useContext(Ctx); if (!c) throw new Error("useApp outside provider"); return c; };

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, set] = useState<AppState>(emptyState); const [all, setAll] = useState<Career[]>([]); const [ready, setReady] = useState(false); const [error, setError] = useState<string | null>(null); const [n, setN] = useState(0);
  const [note, setNote] = useState<{ t: string; bad?: boolean; id: number } | null>(null); const timer = useRef<ReturnType<typeof setTimeout>>(undefined); const [sys, setSys] = useState(false); const user = useRef(state.user); user.current = state.user;
  useEffect(() => { const m = matchMedia("(prefers-reduced-motion: reduce)"); const f = () => setSys(m.matches); f(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  useEffect(() => { let live = true; setError(null); Promise.all([backend.careers(), backend.state()]).then(([c, s]) => { if (!live) return; setAll(c); set(s); setReady(true); }).catch((e) => live && setError(e.message)); return () => { live = false; }; }, [n]);
  const toast = useCallback((t: string, bad?: boolean) => { clearTimeout(timer.current); setNote({ t, bad, id: Date.now() }); timer.current = setTimeout(() => setNote(null), bad ? 6500 : 3200); }, []);
  const run = useCallback<App["run"]>(async (fn, done) => { try { set(await fn(backend)); if (done) toast(done); return true; } catch (e) { toast(e instanceof ApiError ? e.message : "Something went wrong. Try again.", true); return false; } }, [toast]);
  const ensureUser = useCallback(async () => (user.current ? true : run((b) => b.guest())), [run]);
  const toggleSave = useCallback(async (slug: string) => { if (!(await ensureUser())) return; const on = !state.saved.includes(slug); await run((b) => b.setSaved(slug, on), on ? "Saved" : "Removed from saved"); }, [ensureUser, run, state.saved]);
  const calm = sys || state.settings.reduceMotion; useEffect(() => { document.documentElement.classList.toggle("calm", calm); }, [calm]);

  const derived = useMemo(() => {
    const profile = profileOf(state), careers = localise(all, profile.facts.country), matches = all.length ? matchAll(profile, careers) : [], known = hasProfile(state);
    return { profile, careers, bySlug: new Map(careers.map((c) => [c.slug, c])), pack: COUNTRY_PACKS[profile.facts.country ?? "XX"], matches, known, clarity: clarity(profile), recs: known && matches.length ? recommend(profile, careers, matches) : [] };
  }, [state, all]);
  const matchOf = useCallback((s: string) => derived.matches.find((m) => m.slug === s), [derived.matches]);
  return (
    <Ctx.Provider value={{ ready, error, retry: () => setN((x) => x + 1), state, all, ...derived, matchOf, run, ensureUser, toast, set, toggleSave, calm }}>
      <MotionConfig reducedMotion={calm ? "always" : "user"}>{children}</MotionConfig>
      <div aria-live="polite" className="fixed inset-x-0 bottom-24 z-[80] flex justify-center px-4 pointer-events-none md:bottom-8">{note && <div key={note.id} className={`plane raised pointer-events-auto max-w-md px-5 py-3 pr-8 text-[15px] font-semibold shadow-2xl ${note.bad ? "text-warn" : ""}`}>{note.t}</div>}</div>
    </Ctx.Provider>
  );
}
