"use client";

import { useRef, useState } from "react";
import { useResume } from "@/lib/use-resume";

/** Upload / replace / remove the resume. Shows detected skills once one is saved. */
export function ResumeBar({ compact = false }: { compact?: boolean }) {
  const { resume, loaded, save, clear } = useResume();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState("");
  const [showSkills, setShowSkills] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/resume/parse", { method: "POST", body: form });
      const data = (await res.json()) as { text?: string; name?: string; error?: string };
      if (!res.ok || !data.text) throw new Error(data.error ?? "Upload failed.");
      save(data.name ?? file.name, data.text);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  function savePasted() {
    if (pasted.trim().length < 200) {
      setError("That looks too short for a resume — paste the whole thing.");
      return;
    }
    save("Pasted resume", pasted.trim());
    setPasting(false);
    setPasted("");
    setError(null);
  }

  if (!loaded) return <div className="h-14" aria-hidden />;

  const picker = (
    <input
      ref={input}
      type="file"
      accept="application/pdf,.pdf,.txt,text/plain"
      className="hidden"
      onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
    />
  );

  if (resume) {
    return (
      <div className="rounded-xl border border-border bg-surface p-3 text-sm">
        {picker}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-medium">📄 {resume.name}</span>
          <button onClick={() => setShowSkills(!showSkills)} className="text-muted underline">
            {resume.skills.length} skills detected
          </button>
          <span className="ml-auto flex gap-3">
            <button onClick={() => input.current?.click()} className="text-muted underline" disabled={busy}>
              {busy ? "Reading…" : "Replace"}
            </button>
            <button onClick={clear} className="text-muted underline">
              Remove
            </button>
          </span>
        </div>
        {showSkills && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {resume.skills.map((s) => (
              <span key={s} className="rounded-md bg-background px-2 py-0.5 text-xs">
                {s}
              </span>
            ))}
          </div>
        )}
        {!compact && (
          <p className="mt-1 text-xs text-muted">Stored only in this browser. Match % is computed on your device.</p>
        )}
        {error && <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-dashed border-border bg-surface p-4 text-sm">
      {picker}
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 basis-full sm:basis-0">
          <p className="font-medium">Add your resume to see your match % on every job</p>
          <p className="text-xs text-muted">PDF or text. It stays in this browser — nothing is saved on our servers.</p>
        </div>
        <button
          onClick={() => input.current?.click()}
          disabled={busy}
          className="rounded-lg bg-foreground px-3 py-1.5 font-medium text-background disabled:opacity-60"
        >
          {busy ? "Reading…" : "Upload PDF"}
        </button>
        <button onClick={() => setPasting(!pasting)} className="text-muted underline">
          or paste text
        </button>
      </div>
      {pasting && (
        <div className="mt-3 space-y-2">
          <textarea
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            rows={8}
            placeholder="Paste your full resume here…"
            className="w-full rounded-lg border border-border bg-background p-2 text-sm outline-none focus:border-foreground/40"
          />
          <button onClick={savePasted} className="rounded-lg bg-foreground px-3 py-1.5 font-medium text-background">
            Save resume
          </button>
        </div>
      )}
      {error && <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}
