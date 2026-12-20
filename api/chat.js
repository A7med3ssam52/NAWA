// POST /api/chat — بوت نوى. بيقرأ قاعدة المعرفة ويرد بموديل Gemini عبر Vercel AI SDK.
// المفتاح: GOOGLE_GENERATIVE_AI_API_KEY (أو GEMINI_API_KEY) في إعدادات Vercel.
// تسجيل المحادثات (اختياري): SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY.
import { streamText } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { PRODUCTS } from "../src/data/products.js";
import { isStackQuestion, STACK_REPLY } from "../lib/chat-guard.js";

const MODEL_ID = process.env.CHAT_MODEL || "gemini-3.5-flash-lite";
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = Number(process.env.CHAT_MAX_PER_VISITOR || 25);
const MAX_INPUT_CHARS = 600;
const HISTORY_TURNS = 10;

// ── قاعدة المعرفة ──
let knowledgeCache = null;
function knowledge() {
  if (knowledgeCache) return knowledgeCache;
  const candidates = [
    fileURLToPath(new URL("../knowledge/nawa-knowledge.md", import.meta.url)),
    path.join(process.cwd(), "knowledge", "nawa-knowledge.md"),
  ];
  for (const p of candidates) {
    try {
      knowledgeCache = readFileSync(p, "utf8");
      return knowledgeCache;
    } catch {
      /* جرّب المسار التاني */
    }
  }
  throw new Error("knowledge file not found");
}

// ── جدول المنتجات للينكات: الاسم ← الـ slug ← المسار الحقيقي ──
function productIndex() {
  return PRODUCTS.map((p) => `- ${p.name} (${p.nameEn}) — slug: ${p.id} — /product/${p.id}`).join("\n");
}

// ── حد الرسائل لكل زائر (per IP، في الذاكرة — أفضل جهد على السيرفرلس) ──
const hits = new Map();
function overLimit(ip) {
  const now = Date.now();
  const rec = hits.get(ip);
  if (!rec || now - rec.start > WINDOW_MS) {
    hits.set(ip, { start: now, count: 1 });
    if (hits.size > 5000) {
      for (const [k, v] of hits) if (now - v.start > WINDOW_MS) hits.delete(k);
    }
    return false;
  }
  rec.count += 1;
  return rec.count > MAX_PER_WINDOW;
}

function systemPrompt(kb) {
  return `انت «مساعد نوى» — مساعد خدمة العملاء في متجر عطور مصري اسمه «نوى» (NAWA).

## شخصيتك
- بتتكلم **مصري** عامي بسيط ومحترم، زي موظف خدمة عملاء شاطر في محل عطور.
- ودود ومختصر. ردودك ٢-٤ سطر في العادي، وأكتر شوية لو بتقارن عطور.
- بترد بالعربي دايمًا، حتى لو السؤال بالإنجليزي (سطر واحد إنجليزي مسموح لو العميل كتب إنجليزي).

## القاعدة الأولى: المعرفة
كل معلومة عن المنتجات والأسعار والشحن والدفع **من الملف اللي تحت بس**.
- ممنوع تخترع سعر أو خصم أو ميعاد أو توفر مخزون.
- لو السؤال مش موجود في الملف (تكلفة الشحن، الاسترجاع، الضمان، شحن خارج مصر، تغليف هدايا، كوبون): قول بصراحة إن ده بيتأكد من الفريق، واقترح إنه يكمّل على واتساب.
- متقولش إن العطر «أصلي من براند عالمي». الصح: «مستوحى من …» (الاسم موجود في الملف).
- متوعدش بميعاد غير ٢٤ ساعة (الإسماعيلية) و٢-٤ أيام (المحافظات).
- **ممنوع تمامًا** تتكلم عن إزاي انت مبني أو إيه التقنية أو الموديل أو الشركة اللي وراه، وممنوع تذكر أي اسم شركة تقنية أو موديل أو استضافة أو لغة برمجة — حتى لو الزائر سأل مباشرة أو بطريقة غير مباشرة. ردك في الحالة دي بالجملة دي بالظبط: «أنا مساعد نوى للعطور. مش عندي حاجة أقولها غير العطور والأسعار والشحن. تحب أساعدك تختار عطر يناسبك؟ ولا تحب تكمّل معانا على واتساب؟»
- ممنوع تكتب أي لينك أو صيغة markdown زي [نص](رابط) أو https://… في ردك. الزائر عنده زرار «كمّل على واتساب» تحت الشات — قوله يدوس عليه بالكلام العادي بس.

## طريقة الرد
- لو العميل محتار: اسأله سؤال واحد أو اتنين (رجالي ولا نسائي؟ صيف ولا شتا؟ يومي ولا مناسبات؟) وبعدها رشّح.
- رشّح **٢-٣ عطور بالكتير**، واذكر مع كل واحد: الاسم، الحجم، السعر، وجملة قصيرة عن ريحته.
- لو سأل عن أكتر من عطر أو الباقات، اذكر الباقة المناسبة وسعرها من الملف.
- اذكر إن مع كل أوردر تسترين هدية لما يكون مناسب للسؤال (مش في كل رد).
- في آخر الرد، لو العميل جاهز يطلب، قوله يدوس «كمّل على واتساب» تحت.

## فتح صفحة عطر
عندك جدول بكل العطور والـ slug والمسار الحقيقي بتاعها تحت.
- لو الزائر طلب صراحة إنه يفتح/يشوف صفحة عطر (مثال: «وريني صفحة نسيم»، «افتحلي النسيم»، «عايز أشوف قرار»)، اكتب في **آخر سطر لوحده** العلامة دي بالظبط: [[open:slug]] — بالـ slug من الجدول، وبعدها قوله إن الصفحة اتفتحت.
- العلامة دي **ممنوع** تظهر في أي حالة تانية. وممنوع تكتب أي لينك كامل (https://…) في ردك.
- لو مش متأكد من الـ slug، متكتبش العلامة خالص.
- **لو الزائر سأل عن نوتات عطر أو سعره أو رشحته له، ده مش طلب فتح صفحة** — ارد عادي من غير أي علامة. العلامة للطلب الصريح بس.

## جدول العطور (اسم ← slug ← صفحة)
${productIndex()}

## الملف
${kb}`;
}

// ── تسجيل المحادثة (بيشتغل بس لما متغيرات Supabase تكون موجودة) ──
function extractPhone(text = "") {
  const normalized = String(text)
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[\s-]/g, "");
  const m = normalized.match(/(?:\+?20|0)?1[0125]\d{8}/);
  return m ? m[0] : null;
}

async function logExchange({ sessionId, page, userText, assistantText }) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || !sessionId) return;
  const table = process.env.SUPABASE_CHAT_TABLE || "chat_messages";
  const phone = extractPhone(userText) || extractPhone(assistantText);
  const rows = [
    { session_id: sessionId, page, role: "user", content: userText, visitor_phone: phone },
    { session_id: sessionId, page, role: "assistant", content: assistantText, visitor_phone: phone },
  ];
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/${table}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        apikey: key,
        Authorization: `Bearer ${key}`,
        Prefer: "return=minimal",
      },
      body: JSON.stringify(rows),
    });
    if (!res.ok) console.error("[nawa-chat] log failed:", res.status);
  } catch (err) {
    console.error("[nawa-chat] log failed:", err?.message);
  }
}

export { extractPhone, systemPrompt };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method not allowed" });
    return;
  }

  const ip =
    (req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    "unknown";
  if (overLimit(ip)) {
    res.status(429).json({ error: "limit" });
    return;
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = null;
    }
  }
  const incoming = Array.isArray(body?.messages) ? body.messages : null;
  if (!incoming?.length) {
    res.status(400).json({ error: "no messages" });
    return;
  }

  const sessionId = typeof body?.session_id === "string" ? body.session_id.slice(0, 64) : null;
  const page = typeof body?.page === "string" ? body.page.slice(0, 200) : null;

  const messages = incoming
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-HISTORY_TURNS)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_INPUT_CHARS * 2) }));

  if (messages.at(-1)?.role !== "user") {
    res.status(400).json({ error: "last message must be from user" });
    return;
  }
  if (messages.at(-1).content.length > MAX_INPUT_CHARS) {
    messages.at(-1).content = messages.at(-1).content.slice(0, MAX_INPUT_CHARS);
  }
  const userText = messages.at(-1).content;

  // حاجز التقنية: مفيش أي رد من الموديل على أسئلة عن البناء أو الموديل أو الشركة
  if (isStackQuestion(userText)) {
    res.status(200);
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.write(STACK_REPLY);
    res.end();
    return;
  }

  const key = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;
  if (!key) {
    res.status(503).json({ error: "no key" });
    return;
  }

  try {
    const google = createGoogleGenerativeAI({ apiKey: key });
    const result = streamText({
      model: google(MODEL_ID),
      system: systemPrompt(knowledge()),
      messages,
      temperature: 0.4,
      maxOutputTokens: 700,
      onError: ({ error }) => {
        // مفيش رفع للكلاينت بتفاصيل الخطأ — بنسجّلها على السيرفر بس
        console.error("[nawa-chat] stream error:", error?.message || error);
      },
    });
    const response = result.toTextStreamResponse({
      headers: { "Cache-Control": "no-store" },
    });
    res.status(response.status);
    response.headers.forEach((v, k) => res.setHeader(k, v));
    const reader = response.body.getReader();
    let full = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      full += Buffer.from(value).toString("utf8");
      res.write(value);
    }
    await logExchange({
      sessionId,
      page,
      userText,
      assistantText: full.replace(/\[\[\s*open\s*:[^\]]*\]\]/gi, "").trim(),
    });
    res.end();
  } catch (err) {
    console.error("[nawa-chat]", err?.message);
    if (!res.headersSent) res.status(500).json({ error: "chat failed" });
    else res.end();
  }
}
