import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle, Sparkles, X, ArrowUp } from "lucide-react";
import { useNawaChat } from "./useNawaChat";
import { cleanAssistantText } from "../../utils/chatSuggest";

const QUICK = ["محتار تختار؟", "بكام العطور؟", "الشحن بياخد قد إيه؟"];

// التصميم ١ — «الرسالة الورقية»: كارت كريمي دافي، هيدر أسود، إحساس ورقة من المحل
export default function ChatWidgetA({ open, setOpen }) {
  const chat = useNawaChat();
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [chat.messages, open]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 220);
  }, [open]);

  const submit = (e) => {
    e.preventDefault();
    chat.send(chat.input);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="افتح مساعد نوى"
        className="group fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-50 grid h-14 w-14 place-items-center rounded-full bg-ink-950 text-cream-50 shadow-2xl ring-2 ring-cream-50/70 transition-transform hover:scale-105 md:right-6 md:bottom-6"
      >
        <span className="absolute inset-0 rounded-full bg-cream-50/10 opacity-0 transition-opacity group-hover:opacity-100" />
        {open ? <X size={22} strokeWidth={2.2} /> : <Sparkles size={22} strokeWidth={2} />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.section
            data-chat-panel
            data-chat-busy={chat.status === "streaming" ? "true" : "false"}
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed right-4 bottom-[calc(9.5rem+env(safe-area-inset-bottom))] z-50 flex h-[min(600px,76vh)] w-[min(360px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[1.75rem] bg-cream-50 shadow-[0_30px_80px_-20px_rgba(10,10,10,0.45)] ring-1 ring-ink-950/10 md:right-6 md:bottom-24"
          >
            <header className="relative bg-ink-950 px-5 pt-5 pb-4 text-cream-50">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-xl leading-tight font-bold">مساعد نوى</p>
                  <p className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-cream-200/70">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#8fd6a0]" />
                    بيرد فورًا · من ١٠ص لـ ١١م
                  </p>
                </div>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-cream-50/10 text-cream-50">
                  <Sparkles size={16} strokeWidth={2} />
                </span>
              </div>
              <div className="mt-3 h-px w-full bg-cream-50/10" />
            </header>

            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-cream-50 px-4 py-4">
              {chat.messages.map((m) =>
                m.role === "assistant" && m.blocked ? (
                  <p key={m.id} className="rounded-2xl bg-cream-100 px-4 py-3 text-[13px] leading-relaxed font-semibold text-ink-700">
                    وصلت لحد الرسائل في الجلسة. كمّل معانا على واتساب وهنكمل معاك 🤍
                  </p>
                ) : (
                  <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                    <div
                      className={
                        m.role === "user"
                          ? "max-w-[85%] rounded-2xl rounded-bl-md bg-ink-950 px-4 py-2.5 text-[13px] leading-relaxed font-semibold whitespace-pre-line text-cream-50"
                          : "max-w-[88%] rounded-2xl rounded-br-md border border-ink-950/8 bg-cream-100 px-4 py-2.5 text-[13px] leading-relaxed whitespace-pre-line text-ink-800"
                      }
                    >
                      {cleanAssistantText(m.content) || (m.streaming ? "…" : "")}
                    </div>
                  </div>
                )
              )}
            </div>

            {chat.messages.length <= 1 && (
              <div className="flex flex-wrap gap-2 border-t border-ink-950/8 bg-cream-50 px-4 pt-3">
                {QUICK.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => chat.send(q)}
                    className="rounded-full border border-ink-950/15 px-3 py-1.5 text-[11px] font-extrabold text-ink-700 transition-colors hover:bg-ink-950 hover:text-cream-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={submit} className="bg-cream-50 px-3 pt-2 pb-2">
              <div className="flex items-center gap-2 rounded-full border border-ink-950/12 bg-white px-2 py-1.5">
                <input
                  ref={inputRef}
                  data-chat-input
                  value={chat.input}
                  onChange={(e) => chat.setInput(e.target.value)}
                  placeholder={chat.locked ? "الحد خلص — كمّل على واتساب" : "اكتب سؤالك…"}
                  disabled={chat.locked}
                  className="min-w-0 flex-1 bg-transparent px-2 text-[13px] font-semibold text-ink-950 outline-none placeholder:text-ink-400 disabled:opacity-60"
                />
                <button
                  type="submit"
                  data-chat-send
                  disabled={!chat.input.trim() || chat.status === "streaming" || chat.locked}
                  aria-label="ابعت"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink-950 text-cream-50 disabled:opacity-30"
                >
                  <ArrowUp size={16} strokeWidth={2.6} className="-rotate-45" />
                </button>
              </div>
              <a
                href={chat.whatsappHandoff()}
                target="_blank"
                rel="noreferrer"
                className="mt-2 flex items-center justify-center gap-1.5 py-1 text-[11px] font-extrabold text-ink-500 hover:text-ink-950"
              >
                <MessageCircle size={13} strokeWidth={2.4} />
                كمّل على واتساب
              </a>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
