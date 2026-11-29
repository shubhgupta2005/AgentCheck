"use client";

import { useJobPrefs } from "@/lib/use-job-prefs";

export function SaveButton({ jobId }: { jobId: string }) {
  const { isSaved, toggleSaved } = useJobPrefs();
  const saved = isSaved(jobId);
  return (
    <button
      onClick={() => toggleSaved(jobId)}
      aria-pressed={saved}
      className={`rounded-lg border px-4 py-2 text-sm ${saved ? "border-accent text-accent" : "border-border text-muted hover:text-foreground"}`}
    >
      {saved ? "★ Saved" : "☆ Save"}
    </button>
  );
}
