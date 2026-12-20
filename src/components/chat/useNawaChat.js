import { useCallback, useEffect, useRef, useState } from "react";
import { whatsappLink } from "../../config/store";

// حد الرسائل لكل زائر — بيتخزن في المتصفح (per-visitor) + سيرفر كمان بحد لكل IP
export const MAX_VISITOR_MESSAGES = 15;
const STORE_KEY = "nawa_chat_used";
const ENDPOINT = import.meta.env.VITE_CHAT_ENDPOINT || "/api/chat";

export const GREETING =
  "أهلاً بيك في نوى. أنا مساعدك هنا — اسألني عن أي عطر، أو قوللي بتحب إيه وأنا أختارلك.";

export const FALLBACK_REPLY =
  "معلش، حصلت مشكلة في الاتصال. جرّب تاني، أو كمّل معانا على واتساب وهنساعدك على طول.";

function readUsed() {
  try {
    return Number(localStorage.getItem(STORE_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}
function writeUsed(n) {
  try {
    localStorage.setItem(STORE_KEY, String(n));
  } catch {
    /* التخزين مقفول — الحد هيبقى للجلسة بس */
  }
}

// رقم جلسة للزائر — بيتولد مرة في الجلسة، وبيروح مع كل رسالة عشان المحادثة تتسجل كاملة
function sessionId() {
  try {
    const key = "nawa_chat_sid";
    let v = sessionStorage.getItem(key);
    if (!v) {
      v = `s_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(key, v);
    }
    return v;
  } catch {
    return null;
  }
}

export function useNawaChat() {
  const [messages, setMessages] = useState(() => [
    { id: 0, role: "assistant", content: GREETING, greeting: true },
  ]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("idle"); // idle | streaming | error | limit
  const [used, setUsed] = useState(readUsed);
  const abortRef = useRef(null);
  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const remaining = Math.max(0, MAX_VISITOR_MESSAGES - used);
  const locked = remaining === 0;

  const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");

  const whatsappHandoff = useCallback(
    (note) => {
      const q = note || lastUserMessage?.content || "";
      const body = q
        ? `أهلاً نوى 🤍\nكنت بسأل في الشات عن: ${q}\nممكن تساعدوني؟`
        : "أهلاً نوى 🤍\nعايز أسأل عن العطور المتاحة.";
      return whatsappLink(body);
    },
    [lastUserMessage]
  );

  const send = useCallback(
    async (raw) => {
      const text = String(raw ?? "").trim();
      if (!text || status === "streaming") return;
      if (remaining <= 0) {
        setStatus("limit");
        return;
      }

      const base = messagesRef.current.filter((m) => !m.greeting);
      const next = [
        ...base,
        { id: Date.now(), role: "user", content: text },
        { id: Date.now() + 1, role: "assistant", content: "", streaming: true },
      ];
      setMessages(next);
      setInput("");
      setStatus("streaming");

      const payload = next.slice(0, -1).map(({ role, content }) => ({ role, content }));
      const controller = new AbortController();
      abortRef.current = controller;
      const setLast = (patch) =>
        setMessages((prev) => prev.map((m, i) => (i === prev.length - 1 ? { ...m, ...patch } : m)));

      try {
        const res = await fetch(ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: payload,
            session_id: sessionId(),
            page: typeof window !== "undefined" ? window.location.pathname : null,
          }),
          signal: controller.signal,
        });
        if (res.status === 429) {
          setLast({ content: "", streaming: false, blocked: true });
          setStatus("limit");
          setUsed(MAX_VISITOR_MESSAGES);
          writeUsed(MAX_VISITOR_MESSAGES);
          return;
        }
        if (!res.ok || !res.body) throw new Error(`bad response ${res.status}`);

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let acc = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          acc += decoder.decode(value, { stream: true });
          setLast({ content: acc });
        }
        acc += decoder.decode();
        setLast({ content: acc.trim() || FALLBACK_REPLY, streaming: false });
        setStatus("idle");
        const n = used + 1;
        setUsed(n);
        writeUsed(n);
      } catch (err) {
        if (err?.name === "AbortError") return;
        setLast({ content: FALLBACK_REPLY, streaming: false, failed: true });
        setStatus("error");
      }
    },
    [remaining, status, used]
  );

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setMessages([{ id: Date.now(), role: "assistant", content: GREETING, greeting: true }]);
    setInput("");
    setStatus("idle");
    setUsed(0);
    writeUsed(0);
  }, []);

  return {
    messages,
    input,
    setInput,
    send,
    reset,
    status,
    remaining,
    locked,
    used,
    whatsappHandoff,
  };
}
