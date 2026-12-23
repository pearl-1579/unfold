import { useEffect, useState } from "react";
import { Page } from "@/components/ui";

/* Counts visits to the public site with Abacus, a free counting service.
   Each browser is counted once as a person, and once per session as a visit.
   To use this on a copy of the site, change HOST to your own address. */
const HOST = "pearl-1579.github.io";
const API = "https://abacus.jasoncameron.dev";
const SPACE = "unfold-pearl-1579";
export const NOTICE = "We count visits with a small outside service, Abacus. It gets no names, answers or cookies from us.";

async function once(store: Storage, key: string) {
  if (store.getItem(`unfold-${key}`)) return;
  const res = await fetch(`${API}/hit/${SPACE}/${key}`, { referrerPolicy: "no-referrer" });
  if (res.ok) store.setItem(`unfold-${key}`, "1");
}

export function countVisit() {
  if (location.hostname !== HOST) return;
  try {
    void once(localStorage, "people").catch(() => {});
    void once(sessionStorage, "visits").catch(() => {});
  } catch {
    /* Storage is blocked, so this visit is not counted. */
  }
}

async function read(key: string) {
  const res = await fetch(`${API}/get/${SPACE}/${key}`, { cache: "no-store", referrerPolicy: "no-referrer" });
  if (res.status === 404) return 0;
  if (!res.ok) throw new Error("unavailable");
  return Number((await res.json()).value);
}

export function Visitors() {
  const [n, setN] = useState<number[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    /* Whoever checks the numbers is not counted from this browser. */
    try { localStorage.setItem("unfold-people", "1"); sessionStorage.setItem("unfold-visits", "1"); } catch { /* fine */ }
    Promise.all([read("people"), read("visits")]).then(setN).catch(() => setFailed(true));
  }, []);
  return (
    <Page title="Visitors">
      {failed ? <p>The counting service is not answering. Try again in a few minutes.</p> : (
        <dl className="m-0 grid max-w-xl gap-8 sm:grid-cols-2">
          {["Different people", "Visits in total"].map((label, i) => (
            <div key={label}>
              <dt className="text-mute">{label}</dt>
              <dd className="display m-0 mt-2 text-[56px]">{n ? n[i].toLocaleString() : "…"}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="mt-8 max-w-xl text-mute">Counting began on 23 December 2026. A person is one browser, so someone using a phone and a laptop counts twice.</p>
      <a className="btn btn-ghost mt-8" href="./">Go to the site</a>
    </Page>
  );
}
