/**
 * Public Supabase settings for auth. The publishable key is safe in the browser:
 * Row Level Security decides what each signed-in user can read and write.
 */
export const SUPABASE_PUBLIC_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Accounts are optional: without these variables the app runs without login. */
export const authEnabled = Boolean(SUPABASE_PUBLIC_URL && SUPABASE_PUBLISHABLE_KEY);
