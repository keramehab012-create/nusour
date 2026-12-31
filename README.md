# nusour

نسخة العرض الاستاتيكية لمنصة أكاديمية النسور — كونغ فو القاهرة.

الصفحات بتتولّد من نفس دوال الرسم بتاعة المنصة، فالتعديل بيحصل في `assets/render.js` وبعدين بناء.

## البناء والفحص

    node build.mjs     # يكتب صفحات HTML في الجذر
    node scripts/check.mjs

`scripts/check.mjs` بيفتح الصفحات في Chrome headless ويجرّب التسجيل والدخول والتعديل والشات، ومحتاج السايت شغال على بورت قبل ما تشغله:

    python3 -m http.server 4173
    BASE=http://localhost:4173 OUT=./shots node scripts/check.mjs

الفحص بيغطي 22 حاجة: الصفحات، التسجيل، صلاحيات اللاعب/المطوّر، الدفع، والشات.

## الملفات

- `assets/render.js` — دوال الرسم المشتركة
- `build.mjs` — بيولّد صفحات السايت من الدوال
- `scripts/check.mjs` — اختبار end-to-end بـ Chrome DevTools Protocol
- `assets/` — CSS، JS، خطوط، وصور
