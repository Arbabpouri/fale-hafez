# Fale-Hafez (فال حافظ شب یلدا) — Workspace Rules

Interactive 3D **Shab-e Yalda** Divan-e Hafez fortune-telling web app built with modular vanilla HTML, CSS, ES Modules JavaScript, and locally vendored Three.js (`0.170.0`). Zero build step, offline-ready.

## Run Locally

```bash
python3 -m http.server 8000
# Open http://localhost:8000
```

## Non-Negotiable Rules

1. **Pure Vanilla ESM & Offline Assets**: Keep the app runnable without `node`/`npm` or external CDNs. Import Three.js via `<script type="importmap">` pointing to `./vendor/three/`, and keep fonts (`assets/fonts/`), portrait (`assets/images/`), and ambient music (`assets/audio/`) local.
2. **Persian RTL Physical Accuracy**: Divan-e Hafez opens **left-to-right** (spine on `+X` when closed, fore-edge on `-X`). On the tilted fore-edge (`NIYAT_GLIDE`), gliding **RIGHT → LEFT** (`+Z → -Z`) increases page number (`3 → 991`), and **LEFT → RIGHT** decreases it.
3. **Unified Single-Page Faal + Side Selection**: Each page displays both its **poem and concise meaning together** (`renderUnifiedGhazalPageCanvas`). After choosing **«صفحهٔ راست»** or **«صفحهٔ چپ»**, the chosen page glows as **«فال برگزیدهٔ شما»** while the adjacent page stays visibly muted as **«غزل مجاور • انتخاب نشده»**.
4. **Hardcover Overhang & Grounding**: Pages (`1.88×2.58`) stay strictly smaller than leather covers (`2.08×2.82`), and resting positions derive from `TABLE_SUPPORT_Y` (`0.14`) and `BOOK_DIMS` so the book never clips into the cradle or table.
5. **Font Readiness Before Canvas Draw**: Always await `document.fonts.load('48px IranNastaliq')` before drawing cover or page Canvas textures so calligraphy never falls back prematurely.
6. **Authoritative Single Dataset**: `data/hafez_book.json` is the single source of truth for all 495 ghazals (992 pages). Regenerate only via `python3 scripts/build_hafez_book.py`.
7. **Persistent Yalda Scene & Gentle Audio**: The Yalda table stays animated across every state; background Persian ambient audio (`assets/audio/yalda_persian_ambient.wav`) loops seamlessly via `SoundEngine` with safe autoplay unlock.

## Detailed Project Rules

- Architecture & State Machine: [`.agents/rules/architecture.md`](./.agents/rules/architecture.md)
- Dataset Schema & Search: [`.agents/rules/data-schema.md`](./.agents/rules/data-schema.md)
- RTL Typography & 3D Quality: [`.agents/rules/ui-rtl-and-3d.md`](./.agents/rules/ui-rtl-and-3d.md)
- Project Notes & Attribution: [`.agents/project-notes.md`](./.agents/project-notes.md)
- Verification Skill: [`.agents/skills/verify-app/SKILL.md`](./.agents/skills/verify-app/SKILL.md)
