import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { getScoredJob } from "@/lib/radar-server";
import { tailorResume, TailorUnavailableError } from "@/lib/tailor";

export const runtime = "nodejs";
export const maxDuration = 120;

/** Best-effort per-IP limit so a public deployment can't be used to burn API credits. */
const WINDOW_MS = 10 * 60_000;
const LIMIT = 8;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) return true;
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { jobId?: unknown; resumeText?: unknown } | null;
  const jobId = typeof body?.jobId === "string" ? body.jobId : "";
  const resumeText = typeof body?.resumeText === "string" ? body.resumeText.trim() : "";
  if (!jobId || resumeText.length < 200) {
    return NextResponse.json({ error: "Upload your resume first." }, { status: 400 });
  }
  if (resumeText.length > 30_000) {
    return NextResponse.json({ error: "Resume text is too long (30,000 characters max)." }, { status: 413 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "Too many requests — try again in a few minutes." }, { status: 429 });
  }

  const job = await getScoredJob(jobId);
  if (!job) return NextResponse.json({ error: "This job is no longer open." }, { status: 404 });

  try {
    const result = await tailorResume({ resumeText, job });
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof TailorUnavailableError) return NextResponse.json({ error: e.message }, { status: 503 });
    if (e instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "The AI service is busy — try again in a minute." }, { status: 503 });
    }
    if (e instanceof Anthropic.APIError) {
      console.error("tailor: API error", e.status, e.message);
      return NextResponse.json({ error: "The AI service returned an error. Please try again." }, { status: 502 });
    }
    console.error("tailor:", e);
    return NextResponse.json({ error: (e as Error).message || "Something went wrong." }, { status: 500 });
  }
}
