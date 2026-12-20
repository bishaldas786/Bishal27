import type { Metadata } from "next";
import { pages } from "@/lib/data";

export const metadata: Metadata = { title: "Nothing on the line" };

export default function NotFound() {
  return (
    <main id="main" className="pg nf">
      <div className="wrap">
        <p className="kicker">404 · empty hook</p>
        <h1 className="display pg-h">Nothing on <em>this line.</em></h1>
        <p className="lede">That page doesn&apos;t exist. Try one of these instead.</p>
        <nav className="pg-chips nf-links" aria-label="Pages">
          <a href="/">The lake</a>
          {pages.map((p) => <a key={p.href} href={p.href}>{p.label}</a>)}
        </nav>
      </div>
    </main>
  );
}
