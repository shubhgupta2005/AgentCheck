"use client";

import type { User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "./supabase/client";

/**
 * The signed-in user. `undefined` while checking, `null` when signed out or when
 * accounts aren't configured (`enabled` tells the two apart).
 */
export function useUser() {
  const supabase = supabaseBrowser();
  const [user, setUser] = useState<User | null | undefined>(supabase ? undefined : null);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase.auth.getUser().then(({ data }) => alive && setUser(data.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, [supabase]);

  return { user, enabled: !!supabase };
}
