# مساعد نوى (شات بوت الموقع)

بوت بيرد على زوار nawaeg.com بالعامية المصرية من بيانات الموقع بس. شغال ٢٤ ساعة.

## الملفات

| الملف | وظيفته |
|---|---|
| `knowledge/nawa-knowledge.md` | **قاعدة المعرفة** — كل حقيقة عن المنتجات والأسعار والشحن والدفع. البوت مش بيرد إلا من هنا. |
| `api/chat.js` | دالة Vercel: بتقرأ الملف فوق، بتبني الـ system prompt، وبترد stream من Gemini عبر Vercel AI SDK. |
| `src/components/chat/useNawaChat.js` | منطق الشات: الرسائل، الـ streaming، حد الرسائل لكل زائر، رابط التحويل لواتساب. |
| `src/components/chat/ChatWidgetA.jsx` | التصميم ١ — «الرسالة الورقية». |
| `src/components/chat/ChatWidgetB.jsx` | التصميم ٢ — «الزجاج الداكن». |
| `src/components/chat/ChatWidgetC.jsx` | التصميم ٣ — «المستشار العطري» + كروت العطور (المختار). |
| `src/components/chat/index.jsx` | بيختار التصميم ويركّبه في `App.jsx`. |
| `src/utils/chatSuggest.js` | أسماء العطور من نص الرد (للكروت) + علامة فتح صفحة العطر. |
| `docs/chat-logging.md` | تسجيل المحادثات في Supabase. |

## التشغيل

1. مفتاح Gemini من Google AI Studio (مجاني، من غير كارت).
2. في Vercel → Settings → Environment Variables:
   - `GOOGLE_GENERATIVE_AI_API_KEY` = المفتاح (Production + Preview).
   - `CHAT_MODEL` (اختياري) = الموديل، الافتراضي `gemini-3.5-flash-lite`.
   - `CHAT_MAX_PER_VISITOR` (اختياري) = أقصى عدد رسائل لكل IP في الساعة، الافتراضي 25.
   - `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (اختياري) = تسجيل المحادثات.
3. انشر. الدالة بتشتغل على `/api/chat` تلقائيًا — مفيش سيرفر ولا خطة مدفوعة.

## تغيير التصميم

`VITE_CHAT_DESIGN=a` أو `b` أو `c` في متغيرات البيئة، أو للمعاينة بس: `?chat=b` في الرابط.

## فتح صفحة عطر من الشات

البوت عنده جدول العطور الحقيقية (اسم ← slug ← `/product/slug`) جوه الـ system prompt. لما الزائر يطلب صراحة يفتح صفحة عطر، بيرجّع علامة `[[open:slug]]` في آخر سطر. الواجهة بتشيل العلامة من النص، وبتتأكد إن الـ slug موجود فعلًا في `src/data/products.js` قبل ما تفتح الصفحة — أي slug غريب بيتجاهَل، فمفيش لينكات مخترعة.

## حد الرسائل

- في المتصفح: ١٥ رسالة لكل زائر (بتتخزن في `localStorage`).
- على السيرفر: ٢٥ رسالة لكل IP في الساعة (في الذاكرة — أفضل جهد على السيرفرلس).
- لما يوصل الحد، الواجهة بتعرض التحويل على واتساب، والتحويل بيمشي بسؤال الزائر نفسه.

## تعديل المعلومات

عدّل `knowledge/nawa-knowledge.md` بس. لو أضفت عطر جديد، لازم يتضاف في `src/data/products.js` كمان عشان يظهر في الموقع وفي كروت التصميم ٣ وفي جدول اللينكات.
