# یادداشت‌های طراحی و منابع پروژه (Project Notes)

## تصمیم‌های کلیدی

- **فناوری:** HTML / CSS / JavaScript (ES Modules) ساختارمند و بدون نیاز به بیلد (`node`/`npm`) تا به سادگی با `python3 -m http.server` و به‌صورت کاملاً آفلاین اجرا شود.
- **موتور سه‌بعدی:** Three.js `0.170.0` ذخیره‌شده در `vendor/three/` همراه با `OrbitControls`، `RoomEnvironment` و `EffectComposer` + `UnrealBloomPass` + `OutputPass`.
- **پرترهٔ حافظ روی جلد:** نگارگری عمومی (`Public Domain`) از دیوان حافظ شیراز (۱۵۷۰ میلادی، `BNF Suppl. persan 1477`) برش‌خورده و بهینه‌شده در `assets/images/hafez_portrait.jpg` (`540×758`، ~80KB).
- **اشاره‌گر مذهب به‌جای دست:** قلم‌نشانک سه‌بعدی برنجی، لاجوردی و عاج با نگین فیروزه و منگولهٔ زرشکی ابریشمی (`src/scene/pointer.js`) با دقت ریاضی روی لبهٔ طلاکوب صفحات بسته حرکت می‌کند (`راست → چپ`: افزایش شماره صفحه، `چپ → راست`: کاهش شماره صفحه).
- **آهنگ سنتی پس‌زمینه:** فایل `assets/audio/yalda_persian_ambient.wav` (`36s`, `22050 Hz`, 16-bit mono PCM, ~`1.51 MB`) ساخته‌شده با سنتز پایتون (`scripts/generate_music.py`) در دستگاه **بیات اصفهان** (سنتور، نی و بم‌خوانی تنبور با ریورب حلقهٔ پیوسته) همراه با موتور SFX رویه‌ای در `src/utils/audio.js`.
- **صفحه‌آرایی یکپارچهٔ تک‌صفحه‌ای:** هر صفحه شعر کامل و خلاصهٔ معنی/تعبیر همان غزل را یکجا نمایش می‌دهد؛ با انتخاب **«صفحهٔ راست»** یا **«صفحهٔ چپ»**، صفحهٔ برگزیده برجسته و غزل مجاور به‌صورت کم‌رنگ‌تر در کنارش نمایش داده می‌شود.

## منابع داده‌ای و مجوزها

- `data/raw/falgir_hafez.json` — برگرفته از `0xramin/FalGir` با مجوز MIT (`data/raw/falgir_LICENSE.txt`).
- `data/raw/faals_db.json` — برگرفته از `mahmoud-eskandari/HafezFaalDatabase` برای تکمیل معنی کوتاه (۴۹۵/۴۹۵ تطبیق یکتا با شباهت ژاکارد، میانگین `0.931`).
- شناسه و پیوند مرجع گنجور از `api.ganjoor.net/api/ganjoor/cat/24`.
- پرترهٔ حافظ: Wikimedia Commons (`BNF Suppl. persan 1477`, f. 74v, Public Domain).

## هوک‌های کمکی برای بررسی صحنه

شیء `window.__faleHafez` متدهای سبکی برای بررسی مستقیم مراحل صحنه ارائه می‌دهد (`getState`, `getGlideFraction`, `getCurrentPage`, `jumpToScroll`, `jumpToGlide`, `jumpToGhazal`, `openReader`, `setCamera`, `search`, `getCurrentGhazalNumber`, `getChosenSide`).
