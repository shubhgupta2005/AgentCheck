"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CITY_FILTERS } from "@/lib/classify";
import type { CompanyLead } from "@/lib/radar";
import { matchSkills } from "@/lib/skills";
import { authEnabled } from "@/lib/supabase/config";
import type { Quadrant, Scored, SourceId } from "@/lib/types";
import { useJobPrefs } from "@/lib/use-job-prefs";
import { useResume } from "@/lib/use-resume";
import { ResumeBar } from "./ResumeBar";

export interface ClientJob extends Scored {
  id: string;
  source: SourceId;
  company: string;
  title: string;
  url: string;
  applyUrl?: string;
  applyEmail?: string;
  location: string;
  salary?: string;
  preview: string;
  skills: string[];
  cities: string[];
  daysOpen?: number;
  firstSeenAt: string;
}

type WithMatch = ClientJob & { match: number | null; isNew: boolean };

export interface ClientRadar {
  jobs: ClientJob[];
  companies: CompanyLead[];
  lastCrawl?: string;
  sources: Record<string, number>;
}

const QUADRANTS: { id: Quadrant; label: string; hint: string; dot: string; active: string }[] = [
  { id: "apply_now", label: "Apply now", hint: "Hiring · quick to apply", dot: "bg-emerald-500", active: "border-emerald-500/70 bg-emerald-500/5" },
  { id: "worth_effort", label: "Worth the effort", hint: "Hiring · long form", dot: "bg-sky-500", active: "border-sky-500/70 bg-sky-500/5" },
  { id: "low_odds", label: "Low odds", hint: "Weak signals · quick", dot: "bg-amber-500", active: "border-amber-500/70 bg-amber-500/5" },
  { id: "skip", label: "Skip", hint: "Weak signals · long form", dot: "bg-rose-500", active: "border-rose-500/70 bg-rose-500/5" },
];

const SOURCE_LABEL: Record<SourceId, string> = {
  hn: "HN Who's Hiring",
  remotive: "Remotive",
  remoteok: "Remote OK",
  ashby: "Ashby",
  greenhouse: "Greenhouse",
  lever: "Lever",
  yc: "YC",
  inc42: "Inc42",
};

type Sort = "reply" | "match" | "newest";

function timeAgo(iso?: string): string {
  if (!iso) return "never";
  const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  return h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
}

function scoreTone(score: number): string {
  if (score >= 70) return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
  if (score >= 55) return "bg-sky-500/15 text-sky-700 dark:text-sky-300";
  if (score >= 40) return "bg-amber-500/15 text-amber-700 dark:text-amber-300";
  return "bg-rose-500/15 text-rose-700 dark:text-rose-300";
}

function matchTone(m: number): string {
  if (m >= 70) return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
  if (m >= 40) return "bg-sky-500/15 text-sky-700 dark:text-sky-300";
  return "bg-amber-500/15 text-amber-700 dark:text-amber-300";
}

/** Stable pastel per company for the initial badge. */
const AVATAR = [
  "bg-teal-500/15 text-teal-700 dark:text-teal-300",
  "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  "bg-orange-500/15 text-orange-700 dark:text-orange-300",
  "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300",
  "bg-lime-500/15 text-lime-700 dark:text-lime-300",
  "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300",
];
function Avatar({ name, size = "h-9 w-9" }: { name: string; size?: string }) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const letter = name.replace(/[^A-Za-z0-9]/g, "").charAt(0).toUpperCase() || "?";
  return (
    <span aria-hidden className={`${size} grid shrink-0 place-items-center rounded-lg text-sm font-semibold ${AVATAR[h % AVATAR.length]}`}>
      {letter}
    </span>
  );
}

const chip = "rounded-md px-2 py-0.5 text-xs";
const selectCls = "rounded-md border border-border bg-background px-2 py-1 text-sm text-foreground";

export function RadarView({ data }: { data: ClientRadar }) {
  const [tab, setTab] = useState<"jobs" | "saved" | "companies">("jobs");
  const [quadrant, setQuadrant] = useState<Quadrant>("apply_now");
  const [fresherOnly, setFresherOnly] = useState(true);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("reply");
  const [cities, setCities] = useState<string[]>([]);
  const [source, setSource] = useState("all");
  const [within, setWithin] = useState(0);
  const [salaryOnly, setSalaryOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const { resume } = useResume();
  const prefs = useJobPrefs();

  const toggleCity = (c: string) => setCities((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]));
  const activeFilters = cities.length + (source !== "all" ? 1 : 0) + (within ? 1 : 0) + (salaryOnly ? 1 : 0);
  const clearFilters = () => {
    setCities([]);
    setSource("all");
    setWithin(0);
    setSalaryOnly(false);
  };

  const enriched = useMemo<WithMatch[]>(
    () =>
      data.jobs.map((j) => ({
        ...j,
        match: resume ? matchSkills(resume.skills, j.skills).score : null,
        isNew: !!prefs.lastVisit && j.firstSeenAt > prefs.lastVisit,
      })),
    [data.jobs, resume, prefs.lastVisit],
  );

  const effectiveSort: Sort = sort === "match" && !resume ? "reply" : sort;

  const pool = useMemo(() => {
    const q = query.trim().toLowerCase();
    const jobs = enriched.filter(
      (j) =>
        (showHidden || !prefs.hidden.includes(j.id)) &&
        (!fresherOnly || j.fresherFriendly) &&
        (!q || `${j.company} ${j.title} ${j.location} ${j.skills.join(" ")}`.toLowerCase().includes(q)) &&
        (cities.length === 0 || j.cities.some((c) => cities.includes(c))) &&
        (source === "all" || j.source === source) &&
        (within === 0 || (j.daysOpen !== undefined && j.daysOpen <= within)) &&
        (!salaryOnly || !!j.salary),
    );
    if (effectiveSort === "match") jobs.sort((a, b) => (b.match ?? -1) - (a.match ?? -1) || b.reply.score - a.reply.score);
    else if (effectiveSort === "newest") jobs.sort((a, b) => (a.daysOpen ?? 999) - (b.daysOpen ?? 999) || b.reply.score - a.reply.score);
    return jobs;
  }, [enriched, query, fresherOnly, cities, source, within, salaryOnly, effectiveSort, showHidden, prefs.hidden]);

  const counts = useMemo(() => {
    const c: Record<Quadrant, number> = { apply_now: 0, worth_effort: 0, low_odds: 0, skip: 0 };
    for (const j of pool) c[j.quadrant]++;
    return c;
  }, [pool]);

  const visible = pool.filter((j) => j.quadrant === quadrant);
  const savedJobs = enriched.filter((j) => prefs.saved.includes(j.id));
  const hiddenCount = enriched.filter((j) => prefs.hidden.includes(j.id)).length;
  const newCount = enriched.filter((j) => j.isNew && j.fresherFriendly).length;
  const empty = data.jobs.length === 0 && data.companies.length === 0;

  return (
    <main className="mx-auto max-w-5xl px-4 pt-8 pb-12 sm:pt-12">
      <section className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Jobs that actually reply.</h1>
        <p className="mt-3 max-w-2xl text-muted">
          Stop applying to 600 jobs. Every job here is ranked by how likely the company is to reply to a student in
          India — with ghost listings flagged and the time each application takes.
        </p>
        {!empty && (
          <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <div>
              <dt className="sr-only">Open jobs</dt>
              <dd>
                <span className="font-semibold tabular-nums">{data.jobs.length}</span> <span className="text-muted">open jobs</span>
              </dd>
            </div>
            <div>
              <dt className="sr-only">Fresher-friendly, apply now</dt>
              <dd>
                <span className="font-semibold tabular-nums">
                  {enriched.filter((j) => j.quadrant === "apply_now" && j.fresherFriendly).length}
                </span>{" "}
                <span className="text-muted">worth applying today</span>
              </dd>
            </div>
            {newCount > 0 && (
              <div>
                <dt className="sr-only">New since last visit</dt>
                <dd>
                  <span className="font-semibold tabular-nums text-accent">{newCount}</span>{" "}
                  <span className="text-muted">new since your last visit</span>
                </dd>
              </div>
            )}
            <div className="text-muted">Updated {timeAgo(data.lastCrawl)}</div>
          </dl>
        )}
      </section>

      {empty ? (
        <div className="rounded-xl border border-border bg-surface p-10 text-center">
          <p className="font-medium">No jobs yet</p>
          <p className="mt-1 text-sm text-muted">
            Run <code className="rounded bg-surface-2 px-1.5 py-0.5">npm run crawl</code> to fetch jobs, then reload.
          </p>
        </div>
      ) : (
        <>
          <div className="mb-6">
            <ResumeBar />
          </div>

          <nav className="mb-5 flex gap-1 rounded-xl border border-border bg-surface p-1 text-sm" role="tablist">
            {(
              [
                ["jobs", "Jobs", pool.length],
                ["saved", "Saved", savedJobs.length],
                ["companies", "Companies", data.companies.length],
              ] as const
            ).map(([id, label, n]) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`flex-1 rounded-lg px-3 py-2 font-medium transition ${
                  tab === id ? "bg-foreground text-background" : "text-muted hover:text-foreground"
                }`}
              >
                {label} <span className="tabular-nums opacity-70">{n}</span>
              </button>
            ))}
          </nav>

          {tab === "jobs" && (
            <>
              <div className="-mx-4 mb-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <div className="grid min-w-[540px] grid-cols-4 gap-2" role="group" aria-label="Quadrants">
                  {QUADRANTS.map((q) => (
                    <button
                      key={q.id}
                      onClick={() => setQuadrant(q.id)}
                      aria-pressed={quadrant === q.id}
                      className={`rounded-xl border-2 p-3 text-left transition ${
                        quadrant === q.id ? q.active : "border-border bg-surface hover:border-foreground/25"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${q.dot}`} />
                        <span className="text-sm font-semibold">{q.label}</span>
                        <span className="ml-auto text-lg font-semibold tabular-nums">{counts[q.id]}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted">{q.hint}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-3 flex flex-wrap items-center gap-2">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search company, role, skill…"
                  aria-label="Search jobs"
                  className="min-w-0 flex-1 basis-56 rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-foreground/40"
                />
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  aria-expanded={showFilters}
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    activeFilters ? "border-accent text-accent" : "border-border text-muted hover:text-foreground"
                  }`}
                >
                  Filters{activeFilters ? ` · ${activeFilters}` : ""}
                </button>
                <select value={effectiveSort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort" className={`${selectCls} py-2`}>
                  <option value="reply">Best reply odds</option>
                  {resume && <option value="match">Best skill match</option>}
                  <option value="newest">Newest</option>
                </select>
              </div>

              <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={fresherOnly} onChange={(e) => setFresherOnly(e.target.checked)} />
                  Fresher-friendly only
                </label>
                {hiddenCount > 0 && (
                  <button onClick={() => setShowHidden(!showHidden)} className="underline">
                    {showHidden ? "Hide hidden jobs" : `Show ${hiddenCount} hidden`}
                  </button>
                )}
                {activeFilters > 0 && (
                  <button onClick={clearFilters} className="underline">
                    Clear filters
                  </button>
                )}
              </div>

              {showFilters && (
                <div className="mb-4 space-y-3 rounded-xl border border-border bg-surface p-3 text-sm">
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Location">
                    {CITY_FILTERS.map((c) => {
                      const on = cities.includes(c);
                      return (
                        <button
                          key={c}
                          onClick={() => toggleCity(c)}
                          aria-pressed={on}
                          className={`rounded-full border px-2.5 py-1 text-xs transition ${
                            on ? "border-foreground bg-foreground text-background" : "border-border text-muted hover:text-foreground"
                          }`}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-muted">
                    <label className="flex items-center gap-2">
                      Posted
                      <select value={within} onChange={(e) => setWithin(Number(e.target.value))} className={selectCls}>
                        <option value={0}>any time</option>
                        <option value={3}>last 3 days</option>
                        <option value={7}>last week</option>
                        <option value={14}>last 2 weeks</option>
                        <option value={30}>last month</option>
                      </select>
                    </label>
                    <label className="flex items-center gap-2">
                      Source
                      <select value={source} onChange={(e) => setSource(e.target.value)} className={selectCls}>
                        <option value="all">all</option>
                        {Object.keys(data.sources).map((s) => (
                          <option key={s} value={s}>
                            {SOURCE_LABEL[s as SourceId] ?? s}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={salaryOnly} onChange={(e) => setSalaryOnly(e.target.checked)} />
                      Salary listed
                    </label>
                  </div>
                </div>
              )}

              <ul className="space-y-3">
                {visible.map((j) => (
                  <JobCard key={j.id} job={j} prefs={prefs} />
                ))}
                {visible.length === 0 && (
                  <EmptyState
                    title="Nothing in this bucket"
                    body={
                      activeFilters || query
                        ? "Try clearing filters or search."
                        : quadrant === "worth_effort" || quadrant === "skip"
                          ? "None of the current sources use long enterprise forms like Workday."
                          : "Check the other buckets, or come back after the next crawl."
                    }
                  />
                )}
              </ul>
            </>
          )}

          {tab === "saved" && (
            <>
              {prefs.syncError && <p className="mb-3 text-sm text-rose-600 dark:text-rose-400">{prefs.syncError}</p>}
              {!prefs.signedIn && authEnabled && (
                <p className="mb-3 text-sm text-muted">
                  <Link href="/signup" className="underline">
                    Create an account
                  </Link>{" "}
                  to keep saved jobs on every device.
                </p>
              )}
              <ul className="space-y-3">
                {savedJobs.map((j) => (
                  <JobCard key={j.id} job={j} prefs={prefs} />
                ))}
                {savedJobs.length === 0 && (
                  <EmptyState
                    title="No saved jobs yet"
                    body={`Tap ☆ Save on any job to keep it here.${prefs.signedIn ? "" : " Saved jobs live in this browser until you log in."}`}
                  />
                )}
              </ul>
            </>
          )}

          {tab === "companies" && (
            <>
              <p className="mb-3 text-sm text-muted">
                Recently funded startups and YC companies hiring in India or remote — worth a direct note even without a
                matching posting.
              </p>
              <ul className="space-y-3">
                {data.companies.map((c) => (
                  <LeadCard key={c.key} lead={c} />
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </main>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <li className="rounded-xl border border-dashed border-border bg-surface p-8 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted">{body}</p>
    </li>
  );
}

function JobCard({ job: j, prefs }: { job: WithMatch; prefs: ReturnType<typeof useJobPrefs> }) {
  const [open, setOpen] = useState(false);
  const apply = j.applyEmail ? `mailto:${j.applyEmail}` : (j.applyUrl ?? j.url);
  const detail = `/jobs/${encodeURIComponent(j.id)}`;
  const saved = prefs.isSaved(j.id);
  const hidden = prefs.isHidden(j.id);
  const reasons = open ? j.reply.reasons : j.reply.reasons.slice(0, 2);

  return (
    <li className={`rounded-xl border border-border bg-surface p-4 transition hover:border-foreground/20 ${hidden ? "opacity-60" : ""}`}>
      <div className="flex gap-3">
        <Avatar name={j.company} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted">
                <span className="font-medium text-foreground">{j.company}</span>
                {j.location && <span className="truncate">· {j.location}</span>}
                {j.daysOpen !== undefined && <span>· {j.daysOpen === 0 ? "today" : `${j.daysOpen}d`}</span>}
                {j.isNew && <span className="rounded-full bg-accent-soft px-1.5 py-px text-[11px] font-semibold text-accent">New</span>}
              </p>
              <h2 className="mt-0.5 font-semibold leading-snug">
                <Link href={detail} className="hover:underline">
                  {j.title}
                </Link>
              </h2>
            </div>
            <div className={`shrink-0 rounded-lg px-2.5 py-1 text-center ${scoreTone(j.reply.score)}`} title="Reply odds (0–100)">
              <div className="text-lg font-semibold leading-tight tabular-nums">{j.reply.score}</div>
              <div className="text-[10px] uppercase tracking-wide opacity-80">reply</div>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {j.match !== null && <span className={`${chip} font-medium ${matchTone(j.match)}`}>{j.match}% match</span>}
            <span className={`${chip} border border-border`} title={j.effort.reason}>
              ⏱ ~{j.effort.minutes} min
            </span>
            {j.minYears !== undefined && (
              <span className={`${chip} border border-border`}>{j.minYears === 0 ? "0 yrs exp" : `${j.minYears}+ yrs exp`}</span>
            )}
            {j.salary && <span className={`${chip} border border-border`}>{j.salary}</span>}
            {j.ghost.flags.map((f) => (
              <span key={f} className={`${chip} bg-rose-500/10 text-rose-700 dark:text-rose-300`}>
                👻 {f}
              </span>
            ))}
          </div>

          <ul className="mt-2 space-y-0.5 text-sm">
            {reasons.map((r) => (
              <li key={r.text} className="flex gap-2">
                <span
                  className={`w-7 shrink-0 text-right text-xs leading-5 tabular-nums ${
                    r.delta >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {r.delta > 0 ? `+${r.delta}` : r.delta}
                </span>
                <span className="text-muted">{r.text}</span>
              </li>
            ))}
          </ul>
          {j.reply.reasons.length > 2 && (
            <button onClick={() => setOpen(!open)} className="mt-1 text-xs text-muted underline">
              {open ? "Less" : `Why this score? (+${j.reply.reasons.length - 2})`}
            </button>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <a href={apply} target="_blank" rel="noopener" className="rounded-lg bg-foreground px-3 py-1.5 font-medium text-background hover:opacity-90">
              {j.applyEmail ? "Email" : "Apply"}
            </a>
            <Link href={detail} className="rounded-lg border border-border px-3 py-1.5 hover:border-foreground/30">
              Details &amp; tailor
            </Link>
            <button
              onClick={() => prefs.toggleSaved(j.id)}
              aria-pressed={saved}
              className={`rounded-lg border px-3 py-1.5 ${saved ? "border-accent text-accent" : "border-border text-muted hover:text-foreground"}`}
            >
              {saved ? "★ Saved" : "☆ Save"}
            </button>
            <button
              onClick={() => prefs.toggleHidden(j.id)}
              aria-pressed={hidden}
              className="rounded-lg px-2 py-1.5 text-muted hover:text-foreground"
              title={hidden ? "Show this job again" : "Not interested — hide this job"}
            >
              {hidden ? "Unhide" : "Hide"}
            </button>
            <a href={j.url} target="_blank" rel="noopener" className="ml-auto text-xs text-muted underline">
              {SOURCE_LABEL[j.source]}
            </a>
          </div>
        </div>
      </div>
    </li>
  );
}

function LeadCard({ lead: l }: { lead: CompanyLead }) {
  return (
    <li className="rounded-xl border border-border bg-surface p-4">
      <div className="flex gap-3">
        <Avatar name={l.name} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">{l.name}</h2>
            {l.funding && (
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                Just raised
              </span>
            )}
            {l.openRoles > 0 && (
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
                {l.openRoles} open role{l.openRoles > 1 ? "s" : ""}
              </span>
            )}
          </div>
          {l.company?.oneLiner && <p className="text-sm text-muted">{l.company.oneLiner}</p>}
          <ul className="mt-2 space-y-0.5 text-sm">
            {l.why
              .filter((w) => !/open tech role/.test(w))
              .map((w) => (
                <li key={w}>• {w}</li>
              ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-3 text-sm">
            {l.links.map((x) => (
              <a key={x.url} href={x.url} target="_blank" rel="noopener" className="text-muted underline">
                {x.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </li>
  );
}
