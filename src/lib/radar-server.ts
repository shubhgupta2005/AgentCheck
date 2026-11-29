import "server-only";
import { buildRadar, type Radar } from "./radar";
import { loadStore } from "./store";

/**
 * Builds the radar once per process for a short window, so the feed, job pages and
 * the tailoring API don't each re-read the whole store.
 */
const TTL_MS = 60_000;
let cache: { at: number; radar: Promise<Radar> } | undefined;

export function getRadar(): Promise<Radar> {
  if (!cache || Date.now() - cache.at > TTL_MS) {
    const radar = loadStore({ forCrawl: false }).then((s) => buildRadar(s));
    radar.catch(() => (cache = undefined)); // don't cache failures
    cache = { at: Date.now(), radar };
  }
  return cache.radar;
}

export async function getScoredJob(id: string) {
  const radar = await getRadar();
  return radar.jobs.find((j) => j.id === id);
}
