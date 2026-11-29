"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

const MIN_PASSWORD = 8;

/** Maps Supabase auth errors to plain language. */
function friendly(message: string): string {
  if (/invalid login credentials/i.test(message)) return "Wrong email or password.";
  if (/already registered|already exists/i.test(message)) return "An account with this email already exists — log in instead.";
  if (/email not confirmed/i.test(message)) return "This email isn't confirmed yet. (Email confirmation should be off — see the setup notes.)";
  if (/rate limit|too many/i.test(message)) return "Too many attempts. Wait a minute and try again.";
  if (/password/i.test(message) && /least|short|weak/i.test(message)) return `Use a stronger password (at least ${MIN_PASSWORD} characters).`;
  return message;
}

/** Only allow same-site redirects after login. */
function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const supabase = supabaseBrowser();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!supabase) {
    return (
      <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted">
        Accounts aren&apos;t set up on this deployment yet. Everything still works — saved jobs and your resume stay in
        this browser.
      </p>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (mode === "signup" && password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setBusy(true);
    const res =
      mode === "signup"
        ? await supabase!.auth.signUp({ email, password, options: { data: { full_name: name.trim() || null } } })
        : await supabase!.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (res.error) {
      setError(friendly(res.error.message));
      return;
    }
    if (mode === "signup" && !res.data.session) {
      // Email confirmation is still on in Supabase: there's no session until the user clicks the link.
      setError("Account created, but Supabase is asking for email confirmation. Check your inbox, or turn confirmation off in Supabase.");
      return;
    }
    router.replace(next);
    router.refresh();
  }

  const input =
    "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground/40";

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-surface p-5" noValidate>
      {mode === "signup" && (
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={input} />
        </label>
      )}
      <label className="block space-y-1 text-sm">
        <span className="font-medium">Email</span>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          className={input}
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span className="font-medium">Password</span>
        <input
          type="password"
          required
          minLength={mode === "signup" ? MIN_PASSWORD : undefined}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          className={input}
        />
        {mode === "signup" && <span className="text-xs text-muted">At least {MIN_PASSWORD} characters.</span>}
      </label>
      {error && (
        <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy || !email || !password}
        className="w-full rounded-lg bg-foreground px-4 py-2 font-medium text-background disabled:opacity-60"
      >
        {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Log in"}
      </button>
      <p className="text-center text-sm text-muted">
        {mode === "signup" ? (
          <>
            Already have an account?{" "}
            <Link href={`/login${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="underline">
              Log in
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link href={`/signup${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="underline">
              Create an account
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
