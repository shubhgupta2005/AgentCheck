"use client";

import { useState } from "react";
import { matchSkills } from "@/lib/skills";
import type { TailorResult } from "@/lib/tailor";
import { useResume } from "@/lib/use-resume";
import { ResumeBar } from "./ResumeBar";

const FIT_STYLE: Record<TailorResult["fitLevel"], string> = {
  strong: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  moderate: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  stretch: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
};

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          /* clipboard blocked */
        }
      }}
      className="text-xs text-muted underline"
    >
      {done ? "Copied" : label}
    </button>
  );
}

export function JobResumePanel({ jobId, jobSkills }: { jobId: string; jobSkills: string[] }) {
  const { resume } = useResume();
  const [state, setState] = useState<{ status: "idle" | "loading" | "error"; error?: string; result?: TailorResult }>({
    status: "idle",
  });

  const match = resume ? matchSkills(resume.skills, jobSkills) : null;

  async function tailor() {
    if (!resume) return;
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/tailor", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId, resumeText: resume.text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setState({ status: "idle", result: data as TailorResult });
    } catch (e) {
      setState({ status: "error", error: (e as Error).message });
    }
  }

  const r = state.result;

  return (
    <div className="space-y-4">
      <ResumeBar compact />

      {match && (
        <section className="rounded-xl border border-border bg-surface p-4 text-sm">
          <div className="flex items-baseline justify-between">
            <h2 className="font-semibold">Skill match</h2>
            <span className="text-2xl font-semibold tabular-nums">
              {match.score === null ? "—" : `${match.score}%`}
            </span>
          </div>
          {match.score === null && (
            <p className="mt-1 text-xs text-muted">The posting names too few specific skills to score.</p>
          )}
          {match.matched.length > 0 && (
            <div className="mt-3">
              <p className="text-xs text-muted">You have</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {match.matched.map((s) => (
                  <span key={s} className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-300">
                    ✓ {s}
                  </span>
                ))}
              </div>
            </div>
          )}
          {match.missing.length > 0 && (
            <div className="mt-3">
              <p className="text-xs text-muted">Not on your resume</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {match.missing.map((s) => (
                  <span key={s} className="rounded-md bg-amber-500/15 px-2 py-0.5 text-xs text-amber-700 dark:text-amber-300">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {resume && (
        <section className="rounded-xl border border-border bg-surface p-4 text-sm">
          <h2 className="font-semibold">Tailor my resume to this job</h2>
          <p className="mt-1 text-xs text-muted">
            AI rewrites your existing bullets in this job&apos;s language, lists gaps, and drafts a note to the hiring team.
            It never adds experience you don&apos;t have. Your resume is sent to the AI only when you click.
          </p>
          <button
            onClick={tailor}
            disabled={state.status === "loading"}
            className="mt-3 w-full rounded-lg bg-foreground px-3 py-2 font-medium text-background disabled:opacity-60"
          >
            {state.status === "loading" ? "Tailoring… (~30s)" : r ? "Run again" : "Tailor my resume"}
          </button>
          {state.status === "error" && <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{state.error}</p>}
        </section>
      )}

      {r && (
        <div className="space-y-4">
          <section className="rounded-xl border border-border bg-surface p-4 text-sm">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold">Fit</h2>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${FIT_STYLE[r.fitLevel]}`}>{r.fitLevel}</span>
            </div>
            <p className="mt-2">{r.fitSummary}</p>
          </section>

          {r.rewrittenBullets.length > 0 && (
            <section className="rounded-xl border border-border bg-surface p-4 text-sm">
              <h2 className="font-semibold">Rewritten bullets</h2>
              <ul className="mt-2 space-y-3">
                {r.rewrittenBullets.map((b, i) => (
                  <li key={i} className="space-y-1">
                    <p className="text-xs text-muted line-through decoration-muted/50">{b.original}</p>
                    <p>{b.rewritten}</p>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted">{b.why}</span>
                      <CopyButton text={b.rewritten} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {r.keywordsToMirror.length > 0 && (
            <section className="rounded-xl border border-border bg-surface p-4 text-sm">
              <h2 className="font-semibold">Use these exact words</h2>
              <p className="mt-1 text-xs text-muted">Your resume supports these — phrase them as the posting does so ATS filters match.</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {r.keywordsToMirror.map((k) => (
                  <span key={k} className="rounded-md bg-background px-2 py-0.5 text-xs">
                    {k}
                  </span>
                ))}
              </div>
            </section>
          )}

          {r.strengths.length > 0 && (
            <section className="rounded-xl border border-border bg-surface p-4 text-sm">
              <h2 className="font-semibold">What you already show</h2>
              <ul className="mt-2 space-y-2">
                {r.strengths.map((s, i) => (
                  <li key={i}>
                    <span className="font-medium">{s.requirement}</span>
                    <span className="text-muted"> — {s.evidence}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {r.gaps.length > 0 && (
            <section className="rounded-xl border border-border bg-surface p-4 text-sm">
              <h2 className="font-semibold">Gaps and how to close them</h2>
              <ul className="mt-2 space-y-2">
                {r.gaps.map((g, i) => (
                  <li key={i}>
                    <span className="font-medium">{g.requirement}</span>
                    <span className="text-muted"> — {g.suggestion}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="rounded-xl border border-border bg-surface p-4 text-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Note to the hiring team</h2>
              <CopyButton text={r.outreachMessage} />
            </div>
            <p className="mt-2 whitespace-pre-line">{r.outreachMessage}</p>
          </section>

          {r.interviewTopics.length > 0 && (
            <section className="rounded-xl border border-border bg-surface p-4 text-sm">
              <h2 className="font-semibold">Prepare for</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {r.interviewTopics.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
