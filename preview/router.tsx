import { useSyncExternalStore, type AnchorHTMLAttributes } from "react";
/* Stands in for the Next.js router. Only a plain #name survives in an artifact address, so routes map to one, and queries stay in memory. */
const PAGES = ["login", "signup", "onboarding", "assessment", "results", "dna", "careers", "ai-outlook", "compare", "roadmap", "simulator", "conversation", "consultant", "saved", "dashboard", "history", "profile", "settings"];
const toHash = (p: string) => { const s = p.replace(/^\//, ""); return s.startsWith("careers/") ? `careers-${s.slice(8)}` : s === "settings" ? "preferences" : s; };
const fromHash = (h: string): string | null => { const s = h.replace(/^#/, ""); if (!s) return "/"; if (s === "preferences") return "/settings"; if (s.startsWith("careers-")) return `/careers/${s.slice(8)}`; return PAGES.includes(s) ? `/${s}` : null; };
let path = fromHash(location.hash) ?? "/", query = ""; const subs = new Set<() => void>(); const tell = () => subs.forEach((f) => f());
addEventListener("hashchange", () => { const p = fromHash(location.hash); if (p !== null && p !== path) { path = p; query = ""; scrollTo(0, 0); tell(); } });
export function navigate(href: string) { const [p, q = ""] = href.split("?"); query = q; if (p !== path) { path = p; const h = toHash(p); if (h) location.hash = h; else history.pushState(null, "", location.pathname + location.search); } scrollTo({ top: 0, behavior: "instant" }); tell(); }
const use = <T,>(get: () => T) => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, get);
export const usePathname = () => use(() => path);
export const useRouter = () => ({ push: navigate, replace: navigate, back: () => history.back() });
export const useParams = () => ({ slug: use(() => path).split("/")[2] });
let cached = { q: "", v: new URLSearchParams() }; export const useSearchParams = () => use(() => (cached.q === query ? cached.v : (cached = { q: query, v: new URLSearchParams(query) }).v));
export default function Link({ href, onClick, ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) { return <a {...p} href={`#${toHash(href.split("?")[0])}`} onClick={(e) => { onClick?.(e); if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); navigate(href); }} />; }
