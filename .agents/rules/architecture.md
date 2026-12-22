---
description: Module boundaries, state machine transitions, pointer math, and Persian RTL 3D book coordinate conventions.
---

# Architecture & Conventions

## Directory Structure

- `index.html` — Semantic RTL shell + `<script type="importmap">` for vendored Three.js.
- `styles/` — `fonts.css`, `main.css`, `scroll.css`, `panels.css`.
- `src/main.js` — Orchestrator and finite state machine.
- `src/utils/` — `persian.js` (digits & normalization), `audio.js` (ambient Esfahan WAV music + procedural SFX).
- `src/data/hafezStore.js` — In-memory loader & search index for `data/hafez_book.json`.
- `src/scene/` — `textures.js`, `hafezBook.js`, `pointer.js`, `yaldaTable.js`, `sceneManager.js`.
- `src/ui/` — `scrollOverlay.js`, `searchDrawer.js`, `readerModal.js`.
- `vendor/three/` — Self-contained Three.js `0.170.0` (`three.module.js`, `controls/`, `environments/`, `postprocessing/`, `shaders/`).
- `assets/` — `fonts/` (`IranNastaliq.ttf`, `Vazirmatn-*.woff2`), `images/hafez_portrait.jpg` (Shiraz 1570 public domain), `audio/yalda_persian_ambient.wav` (Bayat-e Esfahan 36s seamless loop).
- `data/` — `raw/`, generated `hafez_book.json`, `hafez_index.md`, `README.md`.
- `scripts/` — `build_hafez_book.py`, `search_hafez.py`, `generate_music.py`.
- `docs/screenshots/` — Verified visual captures embedded in `README.md`.

## State Machine Order

1. `LOADING` — Load fonts → fetch `data/hafez_book.json` → initialize 3D scene, bloom pipeline, portrait cover, and ceremonial pointer.
2. `INTRO_PICKUP` — Book rests flush on `BookCradle` (`y = TABLE_SUPPORT_Y + totalClosedHalfThickness`), then lifts smoothly into view showcasing Hafez's portrait cover.
3. `SCROLL_PROMPT` — Deer-skin parchment scroll (`طومار پوست آهو`) unrolls with Nastaliq Fatiha & Salawat; button **«دادم»** beneath.
4. `NIYAT_GLIDE` — Book rotates to expose the left gilded fore-edge (`+Z`/page 1 on screen RIGHT, `-Z`/page 992 on screen LEFT). The gilded brass & lapis pointer glides back and forth (`RIGHT → LEFT` increases page number, `LEFT → RIGHT` decreases it) until click / `Space` / `Enter`.
5. `STOP_AND_OPEN` — Pointer taps the clicked slice with sparkles and retreats; book rotates frontward and opens onto a sealed Tazhib choice spread.
6. `CHOOSE_SIDE` — Two buttons (**«صفحهٔ راست»** / **«صفحهٔ چپ»**) select which page becomes the user's Faal.
7. `REVEAL_SELECTED` → `READING` — Single-leaf curved turn reveals BOTH pages showing poem + meaning together: chosen page glows (**«فال برگزیدهٔ شما»**) and neighbor page sits muted (**«غزل مجاور • انتخاب نشده»**). Includes **«فال دوباره»**, **«مطالعهٔ کامل فال»**, prev/next spread, search drawer, zoom/camera presets (`کتاب`, `متن`, `میز`).
