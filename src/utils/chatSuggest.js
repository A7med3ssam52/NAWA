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
// بنقبل أي صيغة تقريبًا (عربي، مسافات، شرطة، حروف كبيرة) وبنطابقها مع بيانات الموقع،
// وأي علامة مش معروفة بتتشال من العرض بدل ما تطلع للزائر كنص خام.
const ANY_MARKER = /\[\[[^\]]*\]\]/g;
const OPEN_MARKER = /\[\[\s*open\s*:\s*([^\]]+?)\s*\]\]/i;

// تطبيع للعربي: نشيل التشكيل والتطويل، ونوحّد الألف والياء والتاء المربوطة
function normKey(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

// slug أو اسم عربي أو إنجليزي — كله يرجع لـ id حقيقي من بيانات الموقع، وإلا null
export function resolveProductId(raw = "") {
  const value = String(raw).trim();
  if (!value) return null;
  const lower = value.toLowerCase();
  const byId = PRODUCTS.find((p) => p.id === lower);
  if (byId) return byId.id;
  const byIdish = PRODUCTS.find((p) => p.id === lower.replace(/\s+/g, "-"));
  if (byIdish) return byIdish.id;
  const key = normKey(value);
  const byName = PRODUCTS.find((p) => normKey(p.name) === key || normKey(p.nameEn || "") === key);
  return byName ? byName.id : null;
}

export function extractOpenSlug(text = "") {
  const m = String(text).match(OPEN_MARKER);
  return m ? resolveProductId(m[1]) : null;
}

// أي علامة بين [[ ]] بتتشال من الكلام المعروض — معروفة كانت أو مكسورة
export function stripOpenMarker(text = "") {
  return String(text)
    .replace(ANY_MARKER, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// شبكة أمان للعرض: لو الموديل كتب لينك أو صيغة markdown، بنعرض الكلام بس
// (الزرار الحقيقي موجود تحت الشات، فمش محتاجين أي لينك جوه الفقاعة).
export function cleanAssistantText(text = "") {
  return stripOpenMarker(text)
    .replace(/\[([^\]\n]+)\]\((?:[^)\s]+)\)/g, "$1")
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/(^|\s)\*([^*\n]+)\*(?=\s|$)/g, "$1$2")
    .replace(/__([^_\n]+)__/g, "$1")
    .replace(/(^|\s)_([^_\n]+)_(?=\s|$)/g, "$1$2")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/\*\*/g, "")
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
