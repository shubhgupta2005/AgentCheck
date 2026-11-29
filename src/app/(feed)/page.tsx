import { RadarView, type ClientRadar } from "@/components/RadarView";
import { getRadar } from "@/lib/radar-server";
import { cityTags } from "@/lib/classify";
import { daysOpen } from "@/lib/score";
import { extractSkills } from "@/lib/skills";

export const dynamic = "force-dynamic";

export default async function Home() {
  const radar = await getRadar();
  const now = new Date();

  // Ship only what the UI renders — descriptions are trimmed to a preview.
  const data: ClientRadar = {
    lastCrawl: radar.lastCrawl,
    sources: radar.sources,
    companies: radar.companies.slice(0, 150),
    jobs: radar.jobs.map((j) => ({
      id: j.id,
      source: j.source,
      company: j.company,
      title: j.title,
      url: j.url,
      applyUrl: j.applyUrl,
      applyEmail: j.applyEmail,
      location: j.location,
      salary: j.salary,
      preview: j.description.slice(0, 280),
      skills: extractSkills(`${j.title}\n${j.description}`),
      cities: cityTags(j.location, j.remote),
      daysOpen: daysOpen(j, now),
      firstSeenAt: j.firstSeenAt,
      reply: j.reply,
      effort: j.effort,
      ghost: j.ghost,
      quadrant: j.quadrant,
      fresherFriendly: j.fresherFriendly,
      minYears: j.minYears,
    })),
  };

  return <RadarView data={data} />;
}
