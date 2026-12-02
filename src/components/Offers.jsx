import { Gift, Truck } from "lucide-react";
import { OFFERS } from "../data/products";
import SectionHeading from "./SectionHeading";
import Reveal from "./Reveal";

const fmt = (n) => n.toLocaleString("ar-EG");

export default function Offers() {
  return (
    <section id="offers" className="mx-auto max-w-5xl px-4 py-14 md:px-8 md:py-20">
      <SectionHeading kicker="باقات العروض" title="كلما زدت وفرت أكثر" desc="اختار الحجم والفئة، وكل ما تزود عطور السعر بيقل." />
      <div className="grid gap-5 md:grid-cols-2">
        {OFFERS.map((o, i) => (
          <Reveal key={o.id} delay={(i % 2) * 0.08}>
            <div className="h-full rounded-3xl border border-ink-950/10 bg-cream-50 p-5 shadow-lg">
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full bg-ink-950 px-4 py-1.5 text-sm font-extrabold text-cream-50">{o.size}</span>
                <h3 className="font-display text-lg font-bold text-ink-950">{o.tier}</h3>
              </div>
              <p className="mt-2 text-sm font-bold text-ink-500">{o.tagline}</p>
              {o.names && <p className="mt-1 text-xs font-bold text-ink-400">{o.names}</p>}
              <ul className="mt-4 divide-y divide-ink-950/10">
                {o.rows.map((r) => (
                  <li key={r.label} className="flex items-center justify-between gap-3 py-3">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-ink-950">{r.label}</span>
                      {r.best && (
                        <span className="rounded-full bg-ink-950 px-2 py-0.5 text-[11px] font-extrabold text-cream-50">الأوفر</span>
                      )}
                      {r.save && (
                        <span className="rounded-full bg-cream-100 px-2 py-0.5 text-[11px] font-extrabold text-ink-700">وفّر {fmt(r.save)}</span>
                      )}
                    </span>
                    <span className="flex items-baseline gap-2">
                      {r.was && <span className="text-sm font-bold text-ink-400 line-through">{fmt(r.was)}</span>}
                      <span className="text-xl font-black text-ink-950">{fmt(r.now)} ج</span>
                    </span>
                  </li>
                ))}
              </ul>
              {o.note && <p className="mt-3 text-xs font-bold text-ink-500">{o.note}</p>}
            </div>
          </Reveal>
        ))}
      </div>
      <div className="mt-6 flex flex-col items-center gap-2 text-center text-sm font-extrabold text-ink-700">
        <p className="flex items-center gap-2"><Gift size={16} strokeWidth={2.2} aria-hidden="true" /> تستر هدية مع كل عطر · الأسعار بالجنيه المصري</p>
        <p className="flex items-center gap-2"><Truck size={16} strokeWidth={2.2} aria-hidden="true" /> التوصيل داخل الإسماعيلية خلال 24 ساعة</p>
      </div>
    </section>
  );
}
