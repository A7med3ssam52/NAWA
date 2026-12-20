import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle, X, ArrowUp, Leaf } from "lucide-react";
import { useNawaChat } from "./useNawaChat";
import { cleanAssistantText } from "../../utils/chatSuggest";

const QUICK = ["عطر للصيف", "عطور للنساء", "باقات التوفير", "الشحن"];

// التصميم ٢ — «الزجاج الداكن»: درج كامل الارتفاع من اليمين، زجاج شفاف على أسود، خطوط ذهبية
export default function ChatWidgetB({ open, setOpen }) {
  const chat = useNawaChat();
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [chat.messages, open]);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 260);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="افتح مساعد نوى"
        className="fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-50 grid h-14 w-14 place-items-center rounded-full bg-cream-50 text-ink-950 shadow-2xl ring-1 ring-ink-950/10 transition-transform hover:scale-105 md:right-6 md:bottom-6"
      >
        {open ? <X size={22} strokeWidth={2.2} /> : <Leaf size={22} strokeWidth={1.9} />}
        {!open && (
          <span className="absolute -top-1 -left-1 grid h-5 w-5 place-items-center rounded-full bg-ink-950 text-[9px] font-black text-cream-50 ring-2 ring-cream-50">
            AI
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-ink-950/40 backdrop-blur-[2px] sm:hidden"
            />
            <motion.section
              data-chat-panel
              data-chat-busy={chat.status === "streaming" ? "true" : "false"}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              className="fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-ink-950/95 text-cream-50 backdrop-blur-2xl sm:w-[420px] sm:border-l sm:border-cream-50/12"
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-cream-50/10 to-transparent" />

              <header className="relative flex items-center gap-3 px-5 pt-5 pb-4">
                <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-white p-1 ring-1 ring-cream-50/20">
                  <img src="/logo.png" alt="نوى" className="h-full w-full object-contain" />
                  <span className="absolute -bottom-0.5 -left-0.5 h-3 w-3 rounded-full bg-[#8fd6a0] ring-2 ring-ink-950" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg leading-tight font-bold">نوى</p>
                  <p className="text-[11px] font-semibold text-cream-200/60">مساعد عطري · متصل</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="اقفل"
                  className="grid h-9 w-9 place-items-center rounded-full bg-cream-50/10 text-cream-50/80 transition-colors hover:bg-cream-50/20"
                >
                  <X size={17} strokeWidth={2.2} />
                </button>
              </header>
              <div className="mx-5 h-px bg-gradient-to-l from-transparent via-cream-50/25 to-transparent" />

              <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-5">
                {chat.messages.map((m) => (
                  <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                    <div
                      className={
                        m.role === "user"
                          ? "max-w-[85%] rounded-[1.25rem] rounded-bl-md bg-cream-50 px-4 py-2.5 text-[13px] leading-relaxed font-bold whitespace-pre-line text-ink-950"
                          : "max-w-[88%] rounded-[1.25rem] rounded-br-md border border-cream-50/12 bg-cream-50/8 px-4 py-2.5 text-[13px] leading-relaxed whitespace-pre-line text-cream-100 backdrop-blur"
                      }
                    >
                      {cleanAssistantText(m.content) || (m.streaming ? <Typing /> : "")}
                    </div>
                  </div>
                ))}
                {chat.locked && (
                  <p className="rounded-[1.25rem] border border-cream-50/12 bg-cream-50/5 px-4 py-3 text-[12px] leading-relaxed font-semibold text-cream-200/80">
                    خلصت رسايل الجلسة. كمّل معانا على واتساب 🤍
                  </p>
                )}
              </div>

              {chat.messages.length <= 1 && (
                <div className="flex flex-wrap gap-2 px-4 pb-1">
                  {QUICK.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => chat.send(q)}
                      className="rounded-full border border-cream-50/20 px-3 py-1.5 text-[11px] font-extrabold text-cream-100/90 transition-colors hover:border-cream-50/60 hover:bg-cream-50/10"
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
                className="px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]"
              >
                <div className="flex items-center gap-2 rounded-2xl border border-cream-50/15 bg-cream-50/8 p-1.5 backdrop-blur">
                  <input
                    ref={inputRef}
                    data-chat-input
                    value={chat.input}
                    onChange={(e) => chat.setInput(e.target.value)}
                    placeholder={chat.locked ? "كمّل على واتساب" : "اسأل عن أي عطر…"}
                    disabled={chat.locked}
                    className="min-w-0 flex-1 bg-transparent px-2.5 py-1.5 text-[13px] font-semibold text-cream-50 outline-none placeholder:text-cream-200/40 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    data-chat-send
                    disabled={!chat.input.trim() || chat.status === "streaming" || chat.locked}
                    aria-label="ابعت"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cream-50 text-ink-950 disabled:opacity-30"
                  >
                    <ArrowUp size={17} strokeWidth={2.6} className="-rotate-45" />
                  </button>
                </div>
                <a
                  href={chat.whatsappHandoff()}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-cream-50/15 py-2.5 text-[12px] font-extrabold text-cream-100 transition-colors hover:bg-cream-50/10"
                >
                  <MessageCircle size={14} strokeWidth={2.4} />
                  كمّل على واتساب
                </a>
              </form>
            </motion.section>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function Typing() {
  return (
    <span className="flex items-center gap-1 py-0.5">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-cream-100/70"
          animate={{ opacity: [0.25, 1, 0.25] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </span>
  );
}
