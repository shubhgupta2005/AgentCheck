"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Per-browser job preferences: saved jobs, hidden jobs and the previous visit time
 * (for "New" badges). Moves to the user's account once login exists.
 */
const KEY = "agentcheck.prefs.v1";
const VISIT_KEY = "agentcheck.lastVisit";
const EVENT = "agentcheck:prefs";

interface Prefs {
  saved: string[];
  hidden: string[];
}

function read(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Prefs>;
    return { saved: p.saved ?? [], hidden: p.hidden ?? [] };
  } catch {
    return { saved: [], hidden: [] };
  }
}

function write(p: Prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage blocked: changes last for this visit only */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: p }));
}

/** Time of the visit before this one; "New" = first seen by the crawler after it. Updated once per page load. */
let previousVisit: string | null | undefined;
function readPreviousVisit(): string | null {
  if (previousVisit !== undefined) return previousVisit;
  try {
    previousVisit = localStorage.getItem(VISIT_KEY);
    localStorage.setItem(VISIT_KEY, new Date().toISOString());
  } catch {
    previousVisit = null;
  }
  return previousVisit;
}

export function useJobPrefs() {
  const [prefs, setPrefs] = useState<Prefs>({ saved: [], hidden: [] });
  const [lastVisit, setLastVisit] = useState<string | null>(null);

  useEffect(() => {
    setPrefs(read());
    setLastVisit(readPreviousVisit());
    const onChange = (e: Event) => setPrefs((e as CustomEvent<Prefs>).detail ?? read());
    const onStorage = (e: StorageEvent) => e.key === KEY && setPrefs(read());
    window.addEventListener(EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggle = useCallback((list: keyof Prefs, id: string) => {
    const cur = read();
    const has = cur[list].includes(id);
    const next = { ...cur, [list]: has ? cur[list].filter((x) => x !== id) : [...cur[list], id] };
    // Saving un-hides and hiding un-saves: a job is in at most one list.
    const other: keyof Prefs = list === "saved" ? "hidden" : "saved";
    if (!has) next[other] = next[other].filter((x) => x !== id);
    write(next);
    setPrefs(next);
  }, []);

  return {
    saved: prefs.saved,
    hidden: prefs.hidden,
    lastVisit,
    isSaved: (id: string) => prefs.saved.includes(id),
    isHidden: (id: string) => prefs.hidden.includes(id),
    toggleSaved: (id: string) => toggle("saved", id),
    toggleHidden: (id: string) => toggle("hidden", id),
  };
}
