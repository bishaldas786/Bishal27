import type { Metadata } from "next";
import PageShell, { Lines } from "@/components/PageShell";
import { PartnerList } from "@/components/Partners";
import { roles } from "@/lib/data";

export const metadata: Metadata = {
  title: "Partners",
  description: "AI labs, model hubs and creative tools Bishal (@27_bishal) has partnered with on X — Google Labs, Lebrel AI, Morse, Lutheos, Refuseless, Ima Studio.",
  alternates: { canonical: "/partners" },
};

export default function Page() {
  return (
    <PageShell current="/partners" kicker="Partners · already on the line"
      title={<Lines lines={["Teams I've", <em key="e">partnered with.</em>]} />}
      lede="AI labs, model hubs and creative tools I've worked with on X. Each one links to their profile.">
      <ul className="ptn-roles rv">
        {roles.map((r) => <li key={r.org}><span className="mono">{r.role}</span> {r.org}</li>)}
      </ul>
      <div className="rv"><PartnerList /></div>
    </PageShell>
  );
}
