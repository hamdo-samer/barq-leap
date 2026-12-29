# قفزة برق | Barq Leap

[العب في المتصفح](https://barq-leap.authenticcalf32.chatgpt.site/?lang=ar) · [English](https://barq-leap.authenticcalf32.chatgpt.site/?lang=en) · [Türkçe](https://barq-leap.authenticcalf32.chatgpt.site/?lang=tr) · [itch.io](https://hamdoboariqledupst.itch.io/barq-leap)

![قفزة برق](barq-leap/dist/cover.jpg)

ساعد الثعلب على القفز بين الجزر، واجمع البلورات وتحدّ أصدقاءك برابط أو رمز QR. تدعم اللعبة العربية والإنجليزية والتركية، وتحفظ التقدم محليًا في المتصفح.

Jump between floating islands, collect crystals, and send a challenge to a friend. The browser edition uses HTML, Canvas and Web Audio. It runs without a build step.

## تشغيل اللعبة محليًا

من المجلد الرئيسي للمستودع، شغّل خادمًا محليًا باستخدام Python 3.

```sh
cd barq-leap
python -m http.server 9317 --bind 127.0.0.1 --directory dist
```

افتح [اللعبة](http://127.0.0.1:9317/) في المتصفح. لتشغيل الاختبارات باستخدام Node.js 22 أو أحدث، افتح نافذة أخرى في المجلد الرئيسي للمستودع.

```sh
cd barq-leap
node --test tests/*.test.cjs
```

## ملفات المشروع

- [كود اللعبة](barq-leap/dist) و[الرسومات والخطوط](barq-leap/dist/art) و[الاختبارات](barq-leap/tests).
- [أدوات التجهيز](studio) و[مشروع Android](studio/android). مفاتيح توقيع الإصدار خاصة ومستبعدة من المستودع.
- [حزم التشغيل والوسائط](release13) و[إصدارات الويب السابقة](launch). تختلف أرقام الإصدارات حسب المنصة. نسخة Android تجريبية.
- [المكتبات والتراخيص](barq-leap/docs/DEPENDENCIES.md) و[ملاحظات اختبار إصدار 1.3.2](barq-leap/docs/RELEASE-1.3.2.md).

الدعم اختياري عبر itch.io. نسخة الويب المباشرة لا تعرض إعلانات ولا تبيع منتجات. تتضمن حزمة Yandex المنفصلة اختبارات تحاكي خدمات المنصة.
