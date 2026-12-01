import { Gift } from "lucide-react";
import { OFFERS } from "../data/products";
import SectionHeading from "./SectionHeading";
import Reveal from "./Reveal";

const fmt = (n) => n.toLocaleString("ar-EG");

export default function Offers() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-14 md:px-8 md:py-20">
      <SectionHeading kicker="عروض" title="كل ما تزيد، توفّر أكتر" />
      <div className="grid gap-5 md:grid-cols-2">
        {Object.values(OFFERS).map((o, i) => (
          <Reveal key={o.title} delay={i * 0.08}>
            <div className="h-full rounded-3xl border border-ink-950/10 bg-cream-50 p-6 shadow-lg">
              <h3 className="font-display text-xl font-bold text-ink-950">{o.title}</h3>
              <ul className="mt-4 divide-y divide-ink-950/10">
                {o.rows.map((r) => (
                  <li key={r.label} className="flex items-center justify-between gap-3 py-3">
                    <span className="font-bold text-ink-700">{r.label}</span>
                    <span className="flex items-baseline gap-2">
                      <span className="text-sm font-bold text-ink-400 line-through">{fmt(r.was)}</span>
                      <span className="text-xl font-black text-ink-950">{fmt(r.now)} ج</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        ))}
      </div>
      <p className="mt-5 flex items-center justify-center gap-2 text-center text-sm font-extrabold text-ink-700">
        <Gift size={16} strokeWidth={2.2} aria-hidden="true" />
        تسترين هدية مع كل أوردر · الأسعار بالجنيه المصري
      </p>
    </section>
  );
}
