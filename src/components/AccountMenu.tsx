"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useUser } from "@/lib/use-user";

export function AccountMenu() {
  const { user, enabled } = useUser();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  if (!enabled) return null;
  if (user === undefined) return <span className="h-8 w-16" aria-hidden />;

  if (!user) {
    if (pathname === "/login" || pathname === "/signup") return null;
    const next = pathname !== "/" ? `?next=${encodeURIComponent(pathname)}` : "";
    return (
      <div className="flex items-center gap-1.5">
        <Link href={`/login${next}`} className="flex h-8 items-center rounded-lg px-2.5 text-xs text-muted hover:text-foreground">
          Log in
        </Link>
        <Link
          href={`/signup${next}`}
          className="flex h-8 items-center rounded-lg bg-foreground px-2.5 text-xs font-medium text-background"
        >
          Sign up
        </Link>
      </div>
    );
  }

  const name = (user.user_metadata?.full_name as string | undefined) || user.email || "Account";
  const initial = name.trim().charAt(0).toUpperCase();

  async function logout() {
    await supabaseBrowser()?.auth.signOut();
    setOpen(false);
    router.refresh();
  }

  return (
    <div ref={box} className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="grid h-8 w-8 place-items-center rounded-full bg-accent-soft text-sm font-semibold text-accent"
        title={user.email ?? undefined}
      >
        {initial}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-surface p-1 text-sm shadow-lg">
          <div className="border-b border-border px-3 py-2">
            <p className="truncate font-medium">{name}</p>
            {user.email && name !== user.email && <p className="truncate text-xs text-muted">{user.email}</p>}
          </div>
          <button role="menuitem" onClick={logout} className="w-full rounded-lg px-3 py-2 text-left text-muted hover:bg-surface-2 hover:text-foreground">
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
