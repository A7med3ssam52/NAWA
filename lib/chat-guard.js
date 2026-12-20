// حاجز قبل الموديل: أي سؤال عن التقنية أو الموديل أو الشركة وراه بيتقفل هنا،
// والموديل مايتندهش خالص. الرد ثابت ومفيهوش أي اسم شركة أو تقنية.

export const STACK_REPLY =
  "أنا مساعد نوى للعطور. مش عندي حاجة أقولها غير العطور والأسعار والشحن. تحب أساعدك تختار عطر يناسبك؟ ولا تحب تكمّل معانا على واتساب؟";

// توحيد الحروف العربية عشان نمسك كل الصيغ
function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه");
}

// كلمات عربية — substring (متوحّدة الحروف)
const AR_TERMS = [
  "موديل",
  "مودل",
  "جيميناي",
  "جيميني",
  "كلود",
  "انثروبيك",
  "ذكاء اصطناعي",
  "ذكاء اصطناعى",
  "نموذج لغوي",
  "نماذج لغويه",
  "ستاك",
  "فريمورك",
  "فريموورك",
  "تكنولوجيا",
  "رياكت",
  "انجولار",
  "تايلويند",
  "فيرسل",
  "سوبابيز",
  "نيتليفاي",
  "هيروكو",
  "استضافه",
  "هوستنج",
  "قاعده بيانات",
  "داتابيز",
  "برمجه",
  "مبرمج",
  "باك اند",
  "فرونت اند",
  "واجهه برمجيه",
  "خوارزميه",
];

// كلمات إنجليزي — حدود كلمة
const EN_TERMS = [
  "model",
  "models",
  "llm",
  "ai",
  "gpt",
  "chatgpt",
  "openai",
  "gemini",
  "claude",
  "anthropic",
  "llama",
  "copilot",
  "deepseek",
  "mistral",
  "stack",
  "framework",
  "react",
  "vue",
  "angular",
  "vite",
  "nextjs",
  "next.js",
  "tailwind",
  "node",
  "nodejs",
  "javascript",
  "typescript",
  "python",
  "vercel",
  "supabase",
  "netlify",
  "heroku",
  "api",
  "sdk",
  "hosting",
  "server",
  "database",
  "backend",
  "frontend",
  "developer",
];

const EN_RE = new RegExp(`\\b(${EN_TERMS.map((t) => t.replace(".", "\\.")).join("|")})\\b`, "i");

// صيغ السؤال المباشر عن البناء
const INTENT_RES = [
  /مبني|مبنيه|مبني علي|اتبنى|بنيت|بنيتو|بتاعك انت|انت اتعملت|اتعملك/,
  /مين (عملك|صممك|برمجك|بنى|بناك|طورك|صاحبك)/,
  /(بتستخدم|بتشغل|شغال|مبني) .*(ايه|اي|ايه|ايش)/,
  /who (made|built|created|developed) you/,
  /what (model|are you)/,
  /which (model|llm|ai)/,
  /how (were|are) you (built|made)/,
  /are you (chatgpt|gpt|claude|gemini|ai|bot|human)/,
  /بوت ولا|ولا انسان|ولا روبوت|robot|are you human/,
];

export function isStackQuestion(text) {
  const raw = String(text || "");
  if (!raw.trim()) return false;
  const norm = normalize(raw);
  const compact = norm.replace(/\s+/g, " ");

  if (INTENT_RES.some((re) => re.test(compact))) return true;
  if (AR_TERMS.some((t) => compact.includes(t))) return true;
  if (EN_RE.test(raw)) return true;
  return false;
}
