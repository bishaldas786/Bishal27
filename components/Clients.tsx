import { partners, roles } from "@/lib/data";

/* Who I've worked with: logos in one ink, names underneath. */
export default function Clients() {
  return (
    <section id="partners" className="sx cl" data-chapter="partners" aria-labelledby="cl-title">
      <div className="wrap">
        <header className="sx-hd sx-hd--sm">
          <p className="sx-k" data-rv>Partners</p>
          <h2 id="cl-title" className="sx-h sx-h--sm" data-rv><span>Worked with.</span></h2>
        </header>
        <ul className="cl-row" data-rv>
          {partners.map((p) => (
            <li key={p.handle}>
              <a href={`https://x.com/${p.handle}`} target="_blank" rel="noopener" aria-label={`${p.name} on X`}>
                <img src={p.logo} alt="" width={44} height={44} loading="lazy" />
                <span>{p.name}</span>
              </a>
            </li>
          ))}
          {roles.map((r) => (
            <li key={r.org} className="cl-text"><span>{r.org}</span></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
