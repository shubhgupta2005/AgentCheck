import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JobResumePanel } from "@/components/JobResumePanel";
import { SaveButton } from "@/components/SaveButton";
import { getScoredJob } from "@/lib/radar-server";
import { extractSkills } from "@/lib/skills";
import { daysBetween } from "@/lib/text";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const job = await getScoredJob(decodeURIComponent((await params).id));
  return job ? { title: `${job.title} at ${job.company} — AgentCheck` } : { title: "Job not found — AgentCheck" };
}

const QUADRANT_LABEL = {
  apply_now: "Apply now",
  worth_effort: "Worth the effort",
  low_odds: "Low odds",
  skip: "Skip",
} as const;

const SOURCE_LABEL: Record<string, string> = {
  hn: "Hacker News",
  remotive: "Remotive",
  remoteok: "Remote OK",
  ashby: "Ashby",
  greenhouse: "Greenhouse",
  lever: "Lever",
};

/** Turns bare URLs in plain-text postings into links. */
function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s)]+)/g);
  return (
    <>
      {parts.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <a key={i} href={p} target="_blank" rel="noopener nofollow" className="break-all underline">
            {p}
          </a>
        ) : (
          p
        ),
      )}
    </>
  );
}

export default async function JobPage({ params }: Props) {
  const id = decodeURIComponent((await params).id);
  const job = await getScoredJob(id);
  if (!job) notFound();

  const apply = job.applyEmail ? `mailto:${job.applyEmail}` : (job.applyUrl ?? job.url);
  const posted = daysBetween(job.postedAt, new Date());
  const jobSkills = extractSkills(`${job.title}\n${job.description}`);
  const c = job.companyInfo;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
      <Link href="/" className="text-sm text-muted underline">
        ← All jobs
      </Link>

      <header className="mt-4 mb-6">
        <p className="text-sm font-medium text-accent">{job.company}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{job.title}</h1>
        <p className="mt-1 text-muted">
          <span className="font-medium text-foreground">{job.company}</span>
          {job.location && <> · {job.location}</>}
          {job.salary && <> · {job.salary}</>}
          {posted !== undefined && <> · posted {posted === 0 ? "today" : `${posted}d ago`}</>}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a
            href={apply}
            target="_blank"
            rel="noopener"
            className="rounded-lg bg-foreground px-4 py-2 font-medium text-background hover:opacity-90"
          >
            {job.applyEmail ? `Email ${job.applyEmail}` : "Apply on company site"}
          </a>
          <SaveButton jobId={job.id} />
          <a href={job.url} target="_blank" rel="noopener" className="text-sm text-muted underline">
            Original posting on {SOURCE_LABEL[job.source] ?? job.source}
          </a>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          <section className="rounded-xl border border-border bg-surface p-4">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-3xl font-semibold tabular-nums">{job.reply.score}</span>
              <span className="text-sm text-muted">reply odds</span>
              <span className="rounded-full bg-background px-2 py-0.5 text-xs font-medium">{QUADRANT_LABEL[job.quadrant]}</span>
              <span className="text-sm text-muted">
                ⏱ ~{job.effort.minutes} min · {job.effort.reason}
              </span>
            </div>
            <ul className="mt-3 space-y-1 text-sm">
              {job.reply.reasons.map((r) => (
                <li key={r.text} className="flex gap-2">
                  <span
                    className={`w-8 shrink-0 text-right tabular-nums ${
                      r.delta >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {r.delta > 0 ? `+${r.delta}` : r.delta}
                  </span>
                  <span className="text-muted">{r.text}</span>
                </li>
              ))}
            </ul>
            {job.ghost.flags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {job.ghost.flags.map((f) => (
                  <span key={f} className="rounded-md bg-rose-500/10 px-2 py-0.5 text-rose-700 dark:text-rose-300">
                    👻 {f}
                  </span>
                ))}
              </div>
            )}
          </section>

          {(c || job.funding) && (
            <section className="rounded-xl border border-border bg-surface p-4 text-sm">
              <h2 className="font-semibold">About {job.company}</h2>
              {c?.oneLiner && <p className="mt-1 text-muted">{c.oneLiner}</p>}
              <ul className="mt-2 space-y-0.5">
                {c?.teamSize && <li>• {c.teamSize.toLocaleString()} people</li>}
                {c?.ycBatch && <li>• YC {c.ycBatch}</li>}
                {c?.location && <li>• {c.location}</li>}
                {job.funding && (
                  <li>
                    •{" "}
                    <a href={job.funding.url} target="_blank" rel="noopener" className="underline">
                      {job.funding.headline}
                    </a>
                  </li>
                )}
              </ul>
              {c?.website && (
                <a href={c.website} target="_blank" rel="noopener" className="mt-2 inline-block text-muted underline">
                  {c.website.replace(/^https?:\/\//, "")}
                </a>
              )}
            </section>
          )}

          <section className="rounded-xl border border-border bg-surface p-4 sm:p-6">
            <h2 className="mb-3 font-semibold">Job description</h2>
            {job.description ? (
              <div className="text-sm leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">
                <Linkified text={job.description} />
              </div>
            ) : (
              <p className="text-sm text-muted">The company didn&apos;t include a description. See the original posting.</p>
            )}
            {job.description.endsWith("…") && (
              <p className="mt-3 text-xs text-muted">
                Shortened —{" "}
                <a href={job.url} target="_blank" rel="noopener" className="underline">
                  read the full posting
                </a>
                .
              </p>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <JobResumePanel jobId={job.id} jobSkills={jobSkills} />
        </aside>
      </div>
    </main>
  );
}
