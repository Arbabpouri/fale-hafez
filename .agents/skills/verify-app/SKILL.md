---
name: verify-app
description: Validate the Hafez JSON book dataset, check JS syntax/module integrity, and visually verify all 3D stages of Fale-Hafez in a browser.
---

# Verify Fale-Hafez App

1. **Validate dataset integrity**:
   ```bash
   python3 -c "import json; d=json.load(open('data/hafez_book.json', encoding='utf-8')); assert len(d['ghazals'])==495; assert d['meta']['stats']['emptyTabeer']==0; assert d['meta']['stats']['emptyNatije']==0; assert d['meta']['stats']['shortMeaningMatched']==495; print('Dataset OK:', d['meta']['totalPages'], 'pages')"
   python3 scripts/search_hafez.py --query "شب یلدا"
   ```
2. **Start local static server**:
   ```bash
   python3 -m http.server 8000
   ```
3. **Check every interaction stage in browser**:
   - Loading overlay fades cleanly with zero console errors and zero failed requests (including `yalda_persian_ambient.wav`, `hafez_portrait.jpg`, fonts, and Three.js addons).
   - `INTRO_PICKUP`: Gilded Divan with **Hafez portrait medallion** rests cleanly above the velvet `BookCradle` (`TABLE_SUPPORT_Y = 0.14`) and rises smoothly above the Yalda feast.
   - `SCROLL_PROMPT`: Deer-skin scroll unrolls with crisp `IranNastaliq` Fatiha & Salawat text and «دادم» button underneath.
   - `NIYAT_GLIDE`: Book tilts exposing the thick gilded fore-edge; the **gilded brass & lapis pointer stylus** glides smoothly (`RIGHT → LEFT` increases page number `۳ → ۹۹۱`, `LEFT → RIGHT` decreases it).
   - `CHOOSE_SIDE`: Symmetric open V-spread shows clean blue/red Sarlowh headers (ZERO strikethroughs/dots on letters!) and **«صفحهٔ راست»** / **«صفحهٔ چپ»** buttons.
   - `READING`: Single-leaf curved turn reveals BOTH unified pages (poem + meaning together on one page!). Chosen page glows as **«فال برگزیدهٔ شما»** while neighbor stays muted (**«غزل مجاور • انتخاب نشده»**). Check `متن`, `میز` (tea glass, sugar dish, cake, nuts, watermelon, pomegranates, candlesticks all visible and book seated cleanly!), **«فال دوباره»**, search drawer, and full reader modal.
4. **Stop temporary server** if launched solely for verification.
