import type { Metadata } from "next";
import PageShell, { Lines } from "@/components/PageShell";
import { AudienceMap } from "@/components/Audience";

export const metadata: Metadata = {
  title: "Audience",
  description: "Who follows Bishal (@27_bishal): 1.5K of 3.8K followers are verified (39%), led by the US, India and Japan.",
  alternates: { canonical: "/audience" },
};

export default function Page() {
  return (
    <PageShell current="/audience" kicker="Audience · who's on the other end"
      title={<Lines lines={["Followers are a number.", <em key="e">These are people.</em>]} />}
      lede="Nearly four in ten of my followers are verified accounts — builders, founders and engineers, not passive scrollers.">
      <section className="pg-stat rv">
        <p className="pg-big serif num">39%</p>
        <p>of my followers are verified: <b>1.5K of 3.8K</b>.</p>
      </section>
      <div className="rv"><AudienceMap /></div>
      <blockquote className="pg-quote rv">
        <p className="serif">&ldquo;More people bookmark my posts than like them.&rdquo;</p>
        <footer>A like costs nothing. A bookmark means somebody intends to come back and act on it — exactly what you&apos;re paying for when you launch something.</footer>
      </blockquote>
    </PageShell>
  );
}
