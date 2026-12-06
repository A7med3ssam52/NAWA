import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Gift, Truck, X } from "lucide-react";
import { OFFERS } from "../data/products";
import { whatsappLink } from "../config/store";

// بوب أب العروض — بيظهر مرة واحدة لكل زائر (بيتخزن في جلسة المتصفح)، ويقفل بـ X أو بالضغط برة أو بـ Esc
const SEEN_KEY = "nawa-offers-popup-seen-v1";
const OPEN_DELAY = 450;

const fmt = (n) => n.toLocaleString("ar-EG");
const offer = OFFERS.find((o) => o.id === "e50") ?? OFFERS[0];
const bestRow = offer.rows.find((r) => r.best) ?? offer.rows[offer.rows.length - 1];

function hasSeen() {
  try {
    return window.sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    window.sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* المتصفح ممكن يمنع التخزين — البوب اب يظهر عادي بعدها */
  }
}

export default function OffersPopup({ ready }) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const lastFocus = useRef(null);

  const close = useCallback(() => {
    setOpen(false);
    markSeen();
  }, []);

  // الظهور: بعد ما يخلص الـ Preloader، ومرة واحدة بس لكل زائر
  useEffect(() => {
    if (!ready || hasSeen()) return;
    const t = setTimeout(() => {
      lastFocus.current = document.activeElement;
      markSeen();
      setOpen(true);
    }, OPEN_DELAY);
    return () => clearTimeout(t);
  }, [ready]);

  // Esc + قفل سكرول الصفحة + فوكس على زرار الإغلاق
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (lastFocus.current instanceof HTMLElement) lastFocus.current.focus();
    };
  }, [open, close]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-ink-950/70 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={close}
        >
          <motion.div
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="offers-popup-title"
            className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-cream-50 p-5 text-right shadow-2xl outline-none md:p-7"
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            tabIndex={-1}
            ref={panelRef}
          >
            <button
                type="button"
              onClick={close}
              aria-label="إغلاق"
              className="absolute top-4 left-4 grid h-9 w-9 place-items-center rounded-full border border-ink-950/10 bg-cream-50 text-ink-700 transition hover:bg-cream-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-950/30"
            >
              <X size={16} strokeWidth={2.4} aria-hidden="true" />
            </button>

            <div className="flex flex-wrap items-center gap-2 pl-12">
              <span className="rounded-full bg-cream-100 px-3 py-1 text-xs font-extrabold text-ink-700">
                باقات العروض · {offer.size}
              </span>
              <span className="rounded-full bg-cream-100 px-3 py-1 text-xs font-extrabold text-ink-700">
                وفّر لحد ٢٠٠ ج
              </span>
            </div>

            <h2 id="offers-popup-title" className="mt-3 font-display text-2xl font-bold text-ink-950 md:text-3xl">
              كلما زدت… وفرت أكثر
            </h2>
            <p className="mt-2 text-[13px] font-bold leading-relaxed text-ink-500">
              اختار عدد العطور اللي يناسبك من باقة {offer.tier}، والسعر بيقل مع كل عطر.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {offer.rows.map((r) => (
                <div
                  key={r.label}
                  className={
                    r.best
                      ? "rounded-2xl border border-ink-950 bg-ink-950 p-3 text-center text-cream-50 shadow-lg"
                      : "rounded-2xl border border-ink-950/10 bg-cream-50 p-3 text-center shadow-sm"
                  }
                >
                  <div className="flex flex-wrap items-center justify-center gap-1.5 text-sm font-extrabold">
                    <span>{r.label}</span>
                    {r.best && (
                      <span className="rounded-full bg-cream-50/15 px-2 py-0.5 text-[10px] font-extrabold text-cream-50">
                        الأوفر
                      </span>
                    )}
                  </div>
                  <div className={`mt-1 text-2xl font-black ${r.best ? "text-cream-50" : "text-ink-950"}`}>
                    {fmt(r.now)} <span className="text-xs font-extrabold opacity-70">ج</span>
                  </div>
                  <div
                    className={`h-4 text-xs font-bold ${r.was ? "line-through" : ""} ${
                      r.best ? "text-cream-100/60" : "text-ink-400"
                    }`}
                  >
                    {r.was ? `${fmt(r.was)} ج` : "\u00A0"}
                  </div>
                  {r.save ? (
                    <div
                      className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                        r.best ? "bg-cream-50/15 text-cream-50" : "bg-cream-100 text-ink-700"
                      }`}
                    >
                      وفّر {fmt(r.save)} ج
                    </div>
                  ) : (
                    <div className="mt-1.5 text-[11px] font-extrabold text-ink-500">سعر الأساس</div>
                  )}
                </div>
              ))}
            </div>

            <a
              href={whatsappLink(
                `أهلاً NAWA 🤍\nشفت عرض باقات العطور وعايز أطلب باقة ${offer.tier} ${offer.size} — ${bestRow.label} بـ ${bestRow.now} ج.`
              )}
              target="_blank"
              rel="noreferrer"
              onClick={markSeen}
              className="mt-5 block w-full rounded-2xl bg-ink-950 py-3.5 text-center text-sm font-extrabold text-cream-50 transition hover:opacity-90"
            >
              اطلب على واتساب
            </a>

            <div className="mt-3 flex flex-col items-center justify-center gap-1.5 text-center text-[12px] font-extrabold text-ink-700 sm:flex-row sm:gap-4">
              <span className="flex items-center gap-1.5">
                <Gift size={14} strokeWidth={2.2} aria-hidden="true" /> تستر هدية مع كل عطر
              </span>
              <span className="flex items-center gap-1.5">
                <Truck size={14} strokeWidth={2.2} aria-hidden="true" /> توصيل الإسماعيلية خلال ٢٤ ساعة
              </span>
            </div>
            <p className="mt-2 text-center text-[11px] font-bold text-ink-400">
              أسعار بالجنيه المصري · متاح كمان 100 مل وباقة Exclusive
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
