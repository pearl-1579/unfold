import { useCallback, useEffect, useRef, useState } from "react";
interface Dictation { start(): Promise<void>; stop(): Promise<void>; onPartial(f: (e: { text: string }) => void): unknown; onFinal(f: (e: { text: string }) => void): unknown; onState(f: (e: { state: string }) => void): unknown }
let dict: Dictation | null = null; const got = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude?.use("dictation").then((d) => { dict = d as Dictation | null; return !!d; }, () => false) ?? Promise.resolve(false);
export function useVoice(onText: (t: string) => void) {
  const [ok, setOk] = useState(!!dict), [on, setOn] = useState(false), [partial, setPartial] = useState(""), [error, setError] = useState<string | null>(null); const cb = useRef(onText), mine = useRef(false); cb.current = onText;
  useEffect(() => { let live = true; void got.then((x) => { if (!live || !x || !dict) return; setOk(true); dict.onPartial(({ text }) => live && mine.current && setPartial(text)); dict.onFinal(({ text }) => { if (live && mine.current) { setPartial(""); cb.current(text.trim()); } }); dict.onState(({ state }) => { if (live && state === "idle") { mine.current = false; setOn(false); setPartial(""); } }); }); return () => { live = false; if (mine.current) void dict?.stop(); }; }, []);
  const toggle = useCallback(() => { if (!dict) return; if (mine.current) { void dict.stop(); return; } mine.current = true; setError(null); setOn(true); dict.start().catch((e: { code?: string }) => { mine.current = false; setOn(false); if (e.code === "not_granted") setOk(false); setError("Voice input is not available here. Type instead."); }); }, []);
  return { ok, on, partial, error, toggle };
}
