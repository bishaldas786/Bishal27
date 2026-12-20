import type { Metadata } from "next";
import PageShell, { Lines } from "@/components/PageShell";
import { ServiceRows } from "@/components/Services";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Build a package: pick services, see the total, and send the brief to Bishal (@27_bishal) by email or X DM. Prices in USD.",
  alternates: { canonical: "/pricing" },
};

const steps = [
  ["Pick a package", "Add the services you want. One-off work and the monthly retainer are totalled separately."],
  ["Send the brief", "By email or DM — add your product, launch date and links."],
  ["Half upfront", "The rest on delivery. Bundles and repeat work come down from here — just ask."],
  ["Live, then the numbers", "Posts typically in 48 hours, video in 3–4 days, and a performance report 72 hours after it goes live."],
];

export default function Page() {
  return (
    <PageShell current="/pricing" kicker="Pricing · build your package"
      title={<Lines lines={["Pick what you need.", <em key="e">The brief writes itself.</em>]} />}
      lede="Add the services you want, see the total, then send it straight to my inbox or DM. Prices in USD.">
      <div className="rv"><ServiceRows id="pr" /></div>
      <ol className="pg-steps rv">
        {steps.map(([h, p], i) => (
          <li key={h}><span className="mono">{String(i + 1).padStart(2, "0")}</span><b className="serif">{h}</b><p>{p}</p></li>
        ))}
      </ol>
    </PageShell>
  );
}
