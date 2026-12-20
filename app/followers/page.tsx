import type { Metadata } from "next";
import PageShell, { Lines } from "@/components/PageShell";
import StatTable from "@/components/StatTable";

export const metadata: Metadata = {
  title: "Followers",
  description: "Bishal's last 90 days on X: 6.1M impressions, 62.2K bookmarks, 122.3K engagements, 41.5K likes, 3.8K followers, 1.5K verified.",
  alternates: { canonical: "/followers" },
};

export default function Page() {
  return (
    <PageShell current="/followers" kicker="Followers · last 90 days on X"
      title={<Lines lines={["Reach is easy to fake.", <em key="e">This isn't.</em>]} />}
      lede="Straight out of X Analytics — same 90-day window, nothing cropped out of a good week.">
      <StatTable />
    </PageShell>
  );
}
