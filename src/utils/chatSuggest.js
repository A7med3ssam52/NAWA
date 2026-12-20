import { PRODUCTS } from "../data/products";

// كروت العطور في التصميم ٣ بتتجيب من نص رد البوت نفسه — عشان الكروت تطابق الكلام دايمًا
// (لو الموديل ذكر «نسيم» و«سحر»، الكروت هتبقى نسيم وسحر بنفس الترتيب).
const AR_LETTER = "\u0621-\u064A";
const cache = new Map();

function matcher(name) {
  if (!cache.has(name)) {
    cache.set(name, new RegExp(`(^|[^${AR_LETTER}])${name}([^${AR_LETTER}]|$)`));
  }
  return cache.get(name);
}

export function productsInText(text = "", limit = 3) {
  if (!text) return [];
  const hits = [];
  for (const p of PRODUCTS) {
    const m = text.match(matcher(p.name));
    if (m) hits.push({ p, at: m.index ?? 0 });
  }
  return hits.sort((a, b) => a.at - b.at).slice(0, limit).map((h) => h.p);
}

// علامة التنقّل: البوت بيكتب [[open:slug]] في آخر رده لما الزائر يطلب يفتح صفحة.
// السلاك بيتأكد إنه موجود فعلًا في بيانات الموقع — أي slug غريب بيتجاهَل.
const OPEN_MARKER = /\[\[\s*open\s*:\s*([a-z0-9-]+)\s*\]\]/i;

export function extractOpenSlug(text = "") {
  const m = String(text).match(OPEN_MARKER);
  if (!m) return null;
  const slug = m[1].toLowerCase();
  return PRODUCTS.some((p) => p.id === slug) ? slug : null;
}

export function stripOpenMarker(text = "") {
  return String(text).replace(OPEN_MARKER, "").replace(/\n{3,}/g, "\n\n").trim();
}

// شبكة أمان للعرض: لو الموديل كتب لينك أو صيغة markdown، بنعرض الكلام بس
// (الزرار الحقيقي موجود تحت الشات، فمش محتاجين أي لينك جوه الفقاعة).
export function cleanAssistantText(text = "") {
  return stripOpenMarker(text)
    .replace(/\[([^\]\n]+)\]\((?:[^)\s]+)\)/g, "$1")
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/(^|\s)\*([^*\n]+)\*(?=\s|$)/g, "$1$2")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// نية الزائر: هل طلب صراحة يفتح صفحة؟ (حاجز أمان — لو الموديل كتب العلامة من نفسه مش بننقّل)
const OPEN_INTENT = /(افتح|افتحلي|افتح لي|وريني|ورّيني|ورينى|وديني|شوفلي|شوف لي|اعرض|صفحة)/;

export function wantsToOpen(text = "") {
  return OPEN_INTENT.test(String(text));
}

export function productPath(p) {
  return `/product/${p.id}`;
}

export function productImage(p) {
  return p.images?.[0] || p.image || "/logo.png";
}
