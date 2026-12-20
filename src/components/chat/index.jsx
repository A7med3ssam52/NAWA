import { useState } from "react";
import ChatWidgetA from "./ChatWidgetA";
import ChatWidgetB from "./ChatWidgetB";
import ChatWidgetC from "./ChatWidgetC";

// التصميم بيتحدد من VITE_CHAT_DESIGN (a | b | c) — والافتراضي «المستشار العطري» (ج) اللي العميل اختاره.
// ?chat=b أو ?chat=c في الرابط بيبدّل للمعاينة بس (مش بيأثر على الزوار العاديين).
const DESIGNS = { a: ChatWidgetA, b: ChatWidgetB, c: ChatWidgetC };

function pickedDesign() {
  if (typeof window !== "undefined") {
    const q = new URLSearchParams(window.location.search).get("chat");
    if (q && DESIGNS[q.toLowerCase()]) return q.toLowerCase();
  }
  const env = (import.meta.env.VITE_CHAT_DESIGN || "c").toLowerCase();
  return DESIGNS[env] ? env : "c";
}

// المساعد شغال ٢٤ ساعة — مفيش مواعيد عمل.
export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const Widget = DESIGNS[pickedDesign()];
  return <Widget open={open} setOpen={setOpen} />;
}
