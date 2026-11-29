"use client";

import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "./supabase/client";
import { useUser } from "./use-user";

/**
 * Saved and hidden jobs, plus the previous visit time (for "New" badges).
 * Signed out: stored in this browser. Signed in: stored in the user's account
 * (job_prefs table), with this browser keeping a copy for instant rendering.
 */
const KEY = "agentcheck.prefs.v1";
const OWNER_KEY = "agentcheck.prefs.owner";
const MERGED_KEY = "agentcheck.prefs.merged";
const VISIT_KEY = "agentcheck.lastVisit";
const EVENT = "agentcheck:prefs";

export interface Prefs {
  saved: string[];
  hidden: string[];
}
type Kind = "saved" | "hidden";
const EMPTY: Prefs = { saved: [], hidden: [] };

function readLocal(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Prefs>;
    return { saved: p.saved ?? [], hidden: p.hidden ?? [] };
  } catch {
    return EMPTY;
  }
}

function writeLocal(p: Prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage blocked: changes last for this visit only */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: p }));
}

function storageGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function storageSet(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

/** Pure: toggling into one list removes the job from the other (a job is saved OR hidden). */
export function togglePref(p: Prefs, kind: Kind, id: string): { next: Prefs; nowOn: boolean } {
  const has = p[kind].includes(id);
  const other: Kind = kind === "saved" ? "hidden" : "saved";
  const next: Prefs = {
    ...p,
    [kind]: has ? p[kind].filter((x) => x !== id) : [...p[kind], id],
    [other]: has ? p[other] : p[other].filter((x) => x !== id),
  } as Prefs;
  return { next, nowOn: !has };
}

/** One account sync per user per page load, shared by every component using the hook. */
const syncs = new Map<string, Promise<Prefs>>();

async function syncAccount(userId: string): Promise<Prefs> {
  const supabase = supabaseBrowser()!;
  // First login on this browser: fold in jobs saved while signed out (the account wins on conflicts).
  if (storageGet(MERGED_KEY) !== userId && storageGet(OWNER_KEY) !== userId) {
    const local = readLocal();
    const rows = [
      ...local.saved.map((job_id) => ({ user_id: userId, job_id, kind: "saved" })),
      ...local.hidden.map((job_id) => ({ user_id: userId, job_id, kind: "hidden" })),
    ];
    if (rows.length) {
      const { error } = await supabase.from("job_prefs").upsert(rows, { onConflict: "user_id,job_id", ignoreDuplicates: true });
      if (error) throw error;
    }
    storageSet(MERGED_KEY, userId);
  }
  const { data, error } = await supabase.from("job_prefs").select("job_id, kind");
  if (error) throw error;
  const prefs: Prefs = {
    saved: data.filter((r) => r.kind === "saved").map((r) => r.job_id as string),
    hidden: data.filter((r) => r.kind === "hidden").map((r) => r.job_id as string),
  };
  storageSet(OWNER_KEY, userId);
  writeLocal(prefs);
  return prefs;
}

/** Time of the visit before this one; "New" = first seen by the crawler after it. Updated once per page load. */
let previousVisit: string | null | undefined;
function readPreviousVisit(): string | null {
  if (previousVisit !== undefined) return previousVisit;
  previousVisit = storageGet(VISIT_KEY);
  storageSet(VISIT_KEY, new Date().toISOString());
  return previousVisit;
}

export function useJobPrefs() {
  const { user } = useUser();
  const [prefs, setPrefs] = useState<Prefs>(EMPTY);
  const [lastVisit, setLastVisit] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const userId = user?.id;

  useEffect(() => {
    setPrefs(readLocal());
    setLastVisit(readPreviousVisit());
    const onChange = (e: Event) => setPrefs((e as CustomEvent<Prefs>).detail ?? readLocal());
    const onStorage = (e: StorageEvent) => e.key === KEY && setPrefs(readLocal());
    window.addEventListener(EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    if (user === undefined) return; // still checking
    if (user === null) {
      // Signed out after an account owned this browser's copy: don't leave their list behind.
      if (storageGet(OWNER_KEY)) {
        storageSet(OWNER_KEY, null);
        storageSet(MERGED_KEY, null);
        writeLocal(EMPTY);
      }
      return;
    }
    let p = syncs.get(user.id);
    if (!p) {
      p = syncAccount(user.id);
      syncs.set(user.id, p);
      p.catch(() => syncs.delete(user.id));
    }
    p.then(
      () => setSyncError(null),
      (e: Error) => setSyncError(e.message || "Couldn't sync saved jobs"),
    );
  }, [user]);

  const toggle = useCallback(
    async (kind: Kind, id: string) => {
      const { next, nowOn } = togglePref(readLocal(), kind, id);
      writeLocal(next);
      setPrefs(next);
      const supabase = supabaseBrowser();
      if (!userId || !supabase) return;
      const { error } = nowOn
        ? await supabase.from("job_prefs").upsert({ user_id: userId, job_id: id, kind }, { onConflict: "user_id,job_id" })
        : await supabase.from("job_prefs").delete().eq("job_id", id);
      setSyncError(error ? "Couldn't save that change to your account — it's kept in this browser." : null);
    },
    [userId],
  );

  return {
    saved: prefs.saved,
    hidden: prefs.hidden,
    lastVisit,
    syncError,
    signedIn: !!userId,
    isSaved: (id: string) => prefs.saved.includes(id),
    isHidden: (id: string) => prefs.hidden.includes(id),
    toggleSaved: (id: string) => toggle("saved", id),
    toggleHidden: (id: string) => toggle("hidden", id),
  };
}
