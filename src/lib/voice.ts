"use client";
import { useCallback, useEffect, useRef, useState } from "react";
/* Speech to text through the browser, where it exists. Audio is handled by the browser's own speech service, not by us. */
type Rec = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { resultIndex: number; results: { isFinal: boolean; 0: { transcript: string } }[] }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };
export function useVoice(onText: (t: string) => void) {
  const [ok, setOk] = useState(false), [on, setOn] = useState(false), [partial, setPartial] = useState(""), [error, setError] = useState<string | null>(null); const rec = useRef<Rec | null>(null), cb = useRef(onText); cb.current = onText;
  useEffect(() => { const w = window as unknown as Record<string, new () => Rec>; setOk(!!(w.SpeechRecognition ?? w.webkitSpeechRecognition)); return () => rec.current?.stop(); }, []);
  const toggle = useCallback(() => {
    if (rec.current) { rec.current.stop(); return; } const w = window as unknown as Record<string, new () => Rec>; const C = w.SpeechRecognition ?? w.webkitSpeechRecognition; if (!C) return; const r = new C(); r.lang = navigator.language; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => { let live = ""; for (let i = e.resultIndex; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) cb.current(x[0].transcript.trim()); else live += x[0].transcript; } setPartial(live); };
    r.onerror = (e) => setError(e.error === "not-allowed" ? "The microphone is blocked. Allow it in your browser, or type instead." : e.error === "no-speech" ? "We did not hear anything." : "Voice input stopped. You can type instead."); r.onend = () => { rec.current = null; setOn(false); setPartial(""); };
    setError(null); rec.current = r; setOn(true); try { r.start(); } catch { rec.current = null; setOn(false); }
  }, []);
  return { ok, on, partial, error, toggle };
}
