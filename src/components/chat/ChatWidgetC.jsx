import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, ArrowLeft, MessageCircle, Sparkles, X } from "lucide-react";
import { useNawaChat } from "./useNawaChat";
import {
  cleanAssistantText,
  extractOpenSlug,
  productImage,
  productPath,
  productsInText,
  wantsToOpen,
} from "../../utils/chatSuggest";

const QUICK = ["عطر رجالي للصيف", "وريني صفحة نسيم", "عطر نسائي حلو", "الباقات"];

// مساعد استباقي: بعد ٣٠ ثانية من غير أي حركة من الزائر، فقاعة صغيرة جنب الزرار — مرة واحدة في الجلسة
const NUDGE_KEY = "nawa_chat_nudge";
const NUDGE_DELAY = 30000;

const fmt = (n) => n.toLocaleString("ar-EG");

// التصميم ٣ — «المستشار العطري»: شيت من تحت بعرض الشاشة، ورد البوت بينزل معاه كروت عطور حقيقية
// الكروت بتتاخد من أسماء العطور اللي البوت ذكرها، والزرار بيفتح صفحة العطر الحقيقية.
export default function ChatWidgetC({ open, setOpen }) {
  const chat = useNawaChat();
  const navigate = useNavigate();
  const listRef = useRef(null);
  const cardsRef = useRef(null);
  const inputRef = useRef(null);
  const handledRef = useRef(null);

  const lastUser = [...chat.messages].reverse().find((m) => m.role === "user");
  const lastAssistant = [...chat.messages]
    .reverse()
    .find((m) => m.role === "assistant" && !m.greeting);
  const cards = lastAssistant ? productsInText(cleanAssistantText(lastAssistant.content), 3) : [];
  const streaming = chat.status === "streaming";

  useEffect(() => {
    const scroll = () => {
      if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
    };
    scroll();
    const t = setTimeout(scroll, 350);
    return () => clearTimeout(t);
  }, [chat.messages, open, cards.length, streaming]);

  // لو البوت كتب [[open:slug]] — بنفتح صفحة العطر الحقيقية ونقفل الشيت
  useEffect(() => {
    if (!lastAssistant || lastAssistant.streaming || !lastAssistant.content) return;
    if (handledRef.current === lastAssistant.id) return;
    const asked = wantsToOpen(lastUser?.content || "");
    let slug = extractOpenSlug(lastAssistant.content);
    // لو الموديل نسي العلامة أو كتبها غلط، والزائر طلب يفتح صفحة، وفيه عطر واحد مذكور — بنفتحه
    if (!slug && asked) {
      const named = productsInText(cleanAssistantText(lastAssistant.content), 2);
      if (named.length === 1) slug = named[0].id;
    }
    if (!slug) return;
    if (!asked) return;
    handledRef.current = lastAssistant.id;
    navigate(productPath({ id: slug }));
    setOpen(false);
  }, [lastAssistant, lastUser, navigate, setOpen]);

  // في العربي الصف بيمشي من اليمين — بنرجّعه لأوله كل مرة الكروت تتغير
  useEffect(() => {
    if (cardsRef.current) cardsRef.current.scrollLeft = 0;
  }, [cards.length, lastAssistant?.id]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 240);
  }, [open]);

  const [nudge, setNudge] = useState(false);

  // أي حركة من الزائر (سكرول، كليك، كتابة، لمس) بتلغي الفقاعة — ومش بتترجع تاني في نفس الجلسة
  useEffect(() => {
    if (open) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(NUDGE_KEY) === "1";
    } catch {
      /* التخزين مقفول */
    }
    if (seen) return;

    const events = ["scroll", "click", "pointerdown", "keydown", "touchstart", "wheel"];
    const detach = () => events.forEach((e) => window.removeEventListener(e, onAction));
    const onAction = () => {
      clearTimeout(timer);
      detach();
    };
    const timer = setTimeout(() => {
      setNudge(true);
      try {
        sessionStorage.setItem(NUDGE_KEY, "1");
      } catch {
        /* التخزين مقفول */
      }
      detach();
    }, NUDGE_DELAY);
    events.forEach((e) => window.addEventListener(e, onAction, { passive: true }));
    return () => {
      clearTimeout(timer);
      detach();
    };
  }, [open]);

  return (
    <>
      <AnimatePresence>
        {nudge && !open && (
          <motion.div
            data-chat-nudge
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed right-4 bottom-[calc(9.5rem+env(safe-area-inset-bottom))] z-40 flex items-start gap-2 rounded-2xl bg-cream-50 py-2.5 pr-3 pl-2.5 shadow-[0_16px_40px_-16px_rgba(10,10,10,0.5)] ring-1 ring-ink-950/10 md:right-6 md:bottom-24"
          >
            <button
              type="button"
              onClick={() => {
                setNudge(false);
                setOpen(true);
              }}
              className="max-w-[185px] text-right text-[12px] leading-snug font-extrabold text-ink-950"
            >
              محتاج مساعدة تختار عطر؟ أنا هنا.
            </button>
            <button
              type="button"
              onClick={() => setNudge(false)}
              aria-label="اقفل التنبيه"
              className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-ink-400 transition-colors hover:bg-ink-950/5"
            >
              <X size={12} strokeWidth={2.6} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => {
          setNudge(false);
          setOpen(!open);
        }}
        aria-label="افتح مساعد نوى"
        className="fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-50 flex items-center gap-2 rounded-full bg-ink-950 px-4 py-3 text-cream-50 shadow-2xl ring-1 ring-cream-50/25 transition-transform hover:scale-105 md:right-6 md:bottom-6"
      >
        {open ? <X size={20} strokeWidth={2.2} /> : <Sparkles size={19} strokeWidth={2} />}
        {!open && <span className="text-[12px] font-extrabold">مساعد نوى</span>}
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-ink-950/45 backdrop-blur-[2px]"
            />
            <motion.section
              data-chat-panel
              data-chat-busy={streaming ? "true" : "false"}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 32 }}
              className="fixed inset-x-0 bottom-0 z-50 mx-auto flex h-[min(640px,82vh)] w-full max-w-3xl flex-col overflow-hidden rounded-t-[2rem] bg-cream-50 shadow-[0_-20px_60px_-20px_rgba(10,10,10,0.5)]"
            >
              <div className="relative bg-ink-950 px-5 pt-3 pb-5 text-cream-50">
                <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-cream-50/25" />
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold tracking-[0.3em] text-cream-200/60">اسأل نوى</p>
                    <h2 className="font-display mt-1 text-2xl leading-tight font-bold">
                      إيه العطر اللي يشبهك؟
                    </h2>
                    <p className="mt-1 text-[11px] font-semibold text-cream-200/60">
                      من كتالوج ٢٣ عطر — بأسعارهم ومقاساتهم
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="اقفل"
                    className="mb-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream-50/10 text-cream-50/80"
                  >
                    <X size={17} strokeWidth={2.2} />
                  </button>
                </div>
              </div>

              <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4 md:px-6">
                {chat.messages.map((m, i) => {
                  const isLastAssistant = m.role === "assistant" && i === chat.messages.length - 1;
                  return (
                    <div key={m.id}>
                      {m.role === "user" ? (
                        <div className="flex justify-end">
                          <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-ink-950 px-4 py-2.5 text-[13px] leading-relaxed font-semibold text-cream-50">
                            {m.content}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-2">
                          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink-950 text-cream-50">
                            <Sparkles size={13} strokeWidth={2.2} />
                          </span>
                          <div className="max-w-[88%] rounded-2xl rounded-tl-md border border-ink-950/8 bg-cream-100 px-4 py-2.5 text-[13px] leading-relaxed whitespace-pre-line text-ink-800">
                            {cleanAssistantText(m.content) || (m.streaming ? "…" : "")}
                          </div>
                        </div>
                      )}

                      {isLastAssistant && !streaming && cards.length > 0 && (
                        <div ref={cardsRef} className="mt-3 flex gap-2.5 overflow-x-auto pb-1 pl-9">
                          {cards.map((p) => (
                            <div
                              key={p.id}
                              className="w-[150px] shrink-0 overflow-hidden rounded-2xl border border-ink-950/10 bg-white shadow-sm"
                            >
                              <Link to={productPath(p)} className="group block">
                                <div className="h-[86px] w-full overflow-hidden bg-cream-100">
                                  <img
                                    src={productImage(p)}
                                    alt={p.name}
                                    className="h-full w-full object-cover object-top transition-transform group-hover:scale-105"
                                  />
                                </div>
                                <div className="px-2.5 pt-2 pb-2 text-right">
                                  <p className="text-[12px] font-extrabold text-ink-950">{p.name}</p>
                                  <p className="text-[10px] font-bold text-ink-400">{p.category}</p>
                                  <p className="mt-0.5 text-[11px] font-black text-ink-950">
                                    ٥٠ مل · {fmt(p.prices?.["50 مل"] ?? p.price)} ج
                                  </p>
                                </div>
                              </Link>
                              <Link
                                to={productPath(p)}
                                data-open-product={p.id}
                                className="mb-2 mt-0.5 mx-2 flex items-center justify-center gap-1 rounded-xl bg-ink-950 py-1.5 text-[10px] font-extrabold text-cream-50"
                              >
                                <ArrowLeft size={11} strokeWidth={2.6} />
                                افتح صفحة {p.name}
                              </Link>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {chat.messages.length <= 1 && (
                <div className="flex flex-wrap gap-2 px-4 pb-2 md:px-6">
                  {QUICK.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => chat.send(q)}
                      className="rounded-full border border-ink-950/15 bg-cream-100 px-3 py-1.5 text-[11px] font-extrabold text-ink-700"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  chat.send(chat.input);
                }}
                className="border-t border-ink-950/8 bg-cream-50 px-4 pt-3 pb-[calc(0.9rem+env(safe-area-inset-bottom))] md:px-6"
              >
                <div className="flex items-center gap-2 rounded-2xl border border-ink-950/12 bg-white px-2 py-1.5">
                  <input
                    ref={inputRef}
                    data-chat-input
                    value={chat.input}
                    onChange={(e) => chat.setInput(e.target.value)}
                    placeholder={chat.locked ? "الحد خلص — كمّل على واتساب" : "قوللي بتحب إيه…"}
                    disabled={chat.locked}
                    className="min-w-0 flex-1 bg-transparent px-2 text-[13px] font-semibold text-ink-950 outline-none placeholder:text-ink-400 disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    data-chat-send
                    disabled={!chat.input.trim() || streaming || chat.locked}
                    aria-label="ابعت"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ink-950 text-cream-50 disabled:opacity-30"
                  >
                    <ArrowUp size={17} strokeWidth={2.6} className="-rotate-45" />
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-ink-400">
                  <span>{chat.remaining} رسالة متبقية</span>
                  <a
                    href={chat.whatsappHandoff()}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 font-extrabold text-ink-700 hover:text-ink-950"
                  >
                    <MessageCircle size={13} strokeWidth={2.4} />
                    كمّل على واتساب
                  </a>
                </div>
              </form>
            </motion.section>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
