import { services } from "@/lib/data";

/* The rate card as a list: what it is, what it costs. */
export default function Pricing() {
  return (
    <section id="services" className="sx pr" data-chapter="services" aria-labelledby="pr-title">
      <div className="wrap pr-in">
        <header className="sx-hd">
          <p className="sx-k" data-rv>Services</p>
          <h2 id="pr-title" className="sx-h" data-rv><span>Every price, <em>in public.</em></span></h2>
        </header>
        <div>
          <ul className="pr-list">
            {services.map((s) => (
              <li key={s.id} data-rv>
                <span className="pr-name">{s.name}</span>
                <span className="pr-price">{s.priceLabel}{s.unit && <small>{s.unit}</small>}</span>
              </li>
            ))}
          </ul>
          <p className="pr-note" data-rv>USD · Half upfront, half on delivery. <a href="/rates">Full rate card →</a></p>
        </div>
      </div>
    </section>
  );
}
