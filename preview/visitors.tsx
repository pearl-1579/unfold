import { useEffect, useState } from "react";
import { Page } from "@/components/ui";
import { backend } from "./backend";

/* Counts visits to the public site with Abacus, a free counting service.
   Each browser is counted once as a person, once per session as a visit,
   and once each for starting and finishing the test. Answers are never sent.
   To use this on a copy of the site, change HOST to your own address. */
const HOST = "pearl-1579.github.io";
const API = "https://abacus.jasoncameron.dev";
const SPACE = "unfold-pearl-1579";
const COUNTS = { people: "Different people", visits: "Visits in total", started: "Started the test", finished: "Finished the test" };
export const NOTICE = "We count visits, and how many people start and finish the test, with a small outside service, Abacus. It gets no names, answers or cookies from us.";

async function once(store: Storage, key: string) {
  if (store.getItem(`unfold-${key}`)) return;
  const res = await fetch(`${API}/hit/${SPACE}/${key}`, { referrerPolicy: "no-referrer" });
  if (res.ok) store.setItem(`unfold-${key}`, "1");
}

function count(key: keyof typeof COUNTS) {
  if (location.hostname !== HOST) return;
  try {
    void once(key === "visits" ? sessionStorage : localStorage, key).catch(() => {});
  } catch {
    /* Storage is blocked, so this is not counted. */
  }
}

export function countVisit() {
  count("people");
  count("visits");
  const { saveAnswers, completeAssessment } = backend;
  backend.saveAnswers = async (answers) => {
    const state = await saveAnswers(answers);
    if (answers.some((a) => !a.skipped)) count("started");
    return state;
  };
  backend.completeAssessment = async () => {
    const state = await completeAssessment();
    count("finished");
    return state;
  };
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
    try {
      for (const key of ["people", "started", "finished"]) localStorage.setItem(`unfold-${key}`, "1");
      sessionStorage.setItem("unfold-visits", "1");
    } catch { /* fine */ }
    Promise.all(Object.keys(COUNTS).map(read)).then(setN).catch(() => setFailed(true));
  }, []);
  return (
    <Page title="Visitors">
      {failed ? <p>The counting service is not answering. Try again in a few minutes.</p> : (
        <dl className="m-0 grid max-w-xl grid-cols-2 gap-8">
          {Object.values(COUNTS).map((label, i) => (
            <div key={label}>
              <dt className="text-mute">{label}</dt>
              <dd className="display m-0 mt-2 text-[56px]">{n ? n[i].toLocaleString() : "…"}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="mt-8 max-w-xl text-mute">Counting began on 23 December 2026. A person is one browser, so someone using a phone and a laptop counts twice. Started means at least one question answered. Finished means they reached their results.</p>
      <a className="btn btn-ghost mt-8" href="./">Go to the site</a>
    </Page>
  );
}
