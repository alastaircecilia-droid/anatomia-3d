# ANATOMIA 3D
Designed and Programmed by Shahad Zuhair Rahman, Beauty & Laser Student at the University of Córdoba.

## النشر من الهاتف
1. أنشئ مستودعاً Public في github.com (من المتصفح).
2. Settings > Pages > Source: **GitHub Actions**.
3. فك ضغط الملف، ثم Add file > Upload files وارفع كل الملفات الظاهرة.
4. Add file > Create new file، الاسم: `.github/workflows/build.yml`، والصق محتوى build.yml ثم Commit.
5. تبويب Actions: انتظر العلامة الخضراء.
6. Android: من Releases نزّل ANATOMIA3D.apk وثبّته (اسمح بالتثبيت من هذا المصدر).
7. iOS: افتح رابط Pages في Safari > مشاركة > إضافة إلى الشاشة الرئيسية.

## ملاحظات
- APK تجريبي (debug). قبل تثبيت نسخة أحدث قد يلزم حذف القديمة، فتُحذف المشاريع المحفوظة: صدّرها أولاً.
- ملف IPA أصلي يحتاج جهاز Mac وحساب Apple Developer مدفوعاً.
- النماذج تخطيطية، وأجزاؤها متداخلة وغير مدمجة: تحتاج معالجة هندسية قبل الطباعة.
- غير منفذ بعد: STEP، قاعدة مراجع موثقة، استيراد GLB/OBJ، منطقة التلامس.

تشغيل محلي: نفّذ `npm install` ثم أوامر خطوة "Prepare web files" من build.yml، ثم `npx serve www`.
