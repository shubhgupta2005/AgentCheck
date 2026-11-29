"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { THEME_KEY as KEY } from "@/lib/theme";
import { AccountMenu } from "./AccountMenu";

type Theme = "system" | "light" | "dark";

function apply(theme: Theme) {
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

const NEXT: Record<Theme, Theme> = { system: "light", light: "dark", dark: "system" };
const ICON: Record<Theme, string> = { system: "◐", light: "☀", dark: "☾" };

function ThemeToggle() {
  // null until the saved choice is read, so we never re-apply a default over the head script's result.
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    let saved: Theme = "system";
    try {
      saved = (localStorage.getItem(KEY) as Theme) || "system";
    } catch {
      /* storage blocked */
    }
    setTheme(saved);
  }, []);

  useEffect(() => {
    if (!theme) return;
    apply(theme);
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => apply("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [theme]);

  const current = theme ?? "system";
  const cycle = () => {
    const next = NEXT[current];
    setTheme(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* storage blocked */
    }
  };

  return (
    <button
      onClick={cycle}
      className="flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs text-muted hover:text-foreground"
      aria-label={`Theme: ${current}. Click to change.`}
      title={`Theme: ${current}`}
    >
      <span aria-hidden className="text-sm">
        {ICON[current]}
      </span>
      <span className="capitalize">{current}</span>
    </button>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="8" fill="var(--accent)" />
      <circle cx="16" cy="16" r="9" fill="none" stroke="var(--surface)" strokeWidth="2" opacity="0.45" />
      <circle cx="16" cy="16" r="4.5" fill="none" stroke="var(--surface)" strokeWidth="2" opacity="0.7" />
      <path d="M16 16 L24 9" stroke="var(--surface)" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="16" cy="16" r="1.8" fill="var(--surface)" />
    </svg>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <Logo className="h-7 w-7" />
          AgentCheck
        </Link>
        <span className="hidden text-xs text-muted sm:inline">jobs that actually reply</span>
        <div className="ml-auto flex items-center gap-2">
          <a
            href="https://github.com/shubhgupta2005/AgentCheck"
            target="_blank"
            rel="noopener"
            className="hidden h-8 items-center rounded-lg border border-border px-2.5 text-xs text-muted hover:text-foreground sm:flex"
          >
            GitHub
          </a>
          <ThemeToggle />
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
