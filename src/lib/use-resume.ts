"use client";

import { useCallback, useEffect, useState } from "react";
import { extractSkills } from "./skills";

export interface StoredResume {
  name: string;
  text: string;
  skills: string[];
  savedAt: string;
}

const KEY = "agentcheck.resume.v1";
const EVENT = "agentcheck:resume";

function read(): StoredResume | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as StoredResume) : null;
  } catch {
    return null;
  }
}

/**
 * The resume lives only in this browser (localStorage). It is sent to the server
 * only when the user asks for AI tailoring.
 */
export function useResume() {
  const [resume, setState] = useState<StoredResume | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setState(read());
    setLoaded(true);
    const sync = () => setState(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const save = useCallback((name: string, text: string) => {
    const next: StoredResume = { name, text, skills: extractSkills(text), savedAt: new Date().toISOString() };
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage blocked (private mode): keep it in memory for this visit */
    }
    setState(next);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  const clear = useCallback(() => {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    setState(null);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { resume, loaded, save, clear };
}
