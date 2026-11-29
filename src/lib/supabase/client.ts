"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { authEnabled, SUPABASE_PUBLIC_URL, SUPABASE_PUBLISHABLE_KEY } from "./config";

let client: SupabaseClient | null = null;

/** Browser Supabase client (singleton), or null when accounts aren't configured. */
export function supabaseBrowser(): SupabaseClient | null {
  if (!authEnabled) return null;
  client ??= createBrowserClient(SUPABASE_PUBLIC_URL!, SUPABASE_PUBLISHABLE_KEY!);
  return client;
}
