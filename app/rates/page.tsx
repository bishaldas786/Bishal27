import type { Metadata } from "next";
import PageShell, { Lines } from "@/components/PageShell";
import { services, terms } from "@/lib/data";

export const metadata: Metadata = {
  title: "Rates",
  description: "Bishal's rate card: repost $30, quote post $50, post $60, video + post $80, long-term $200–300 a month. What each includes and how long it takes.",
  alternates: { canonical: "/rates" },
};

export default function Page() {
  return (
    <PageShell current="/rates" kicker="Rates · every price, in public"
      title={<Lines lines={["Every price,", <em key="e">in public.</em>]} />} lede={terms}>
      <ol className="rc">
        {services.map((s, i) => (
          <li key={s.id} className={`rc-row rv ${s.featured ? "is-feat" : ""}`}>
            <span className="mono rc-n">{String(i + 1).padStart(2, "0")}</span>
            <div className="rc-name">
              <h2 className="serif">{s.name}</h2>
              {(s.tag !== s.name || s.featured) && <p className="mono">{[s.tag !== s.name && s.tag, s.featured && "most booked"].filter(Boolean).join(" · ")}</p>}
            </div>
            <p className="rc-price serif num">{s.priceLabel}{s.unit && <small>{s.unit}</small>}</p>
            <div className="rc-body">
              <p className="serif rc-line">{s.line}</p>
              <ul>{s.deliverables.map((d) => <li key={d}>{d}</li>)}</ul>
              <p className="mono rc-turn">{s.turnaround}</p>
            </div>
          </li>
        ))}
      </ol>
      <section className="pg-incl rv" aria-labelledby="incl">
        <p className="kicker">Every deal includes</p>
        <h2 id="incl" className="h2">No vague <em>&ldquo;exposure&rdquo;.</em></h2>
        <dl>
          <div><dt className="serif">The asset</dt><dd>Made for your product, not a template with a logo dropped in.</dd></div>
          <div><dt className="serif">The post</dt><dd>On my timeline, in my voice — my audience can tell the difference in one line.</dd></div>
          <div><dt className="serif">The numbers</dt><dd>A performance report 72 hours after anything goes live.</dd></div>
        </dl>
        <a className="pg-more" href="/pricing">Build a package →</a>
      </section>
    </PageShell>
  );
}
