---
description: Persian RTL UI, Nastaliq typography, Three.js lighting/materials, and performance guidelines.
---

# UI, RTL Typography & 3D Quality Standards

## Persian & Nastaliq Typography

- Root document must always keep `<html lang="fa" dir="rtl">`.
- Use `IranNastaliq` (`./assets/fonts/IranNastaliq.ttf`) for the book cover, scroll calligraphy, Sarlowh headings, and unified-page verses (≤ 10 beyts on the 3D canvas; gracefully switch to crisp `Vazirmatn` for 11–25 beyt ghazals so every word and the lower meaning card remain legible with zero overflow).
- Always give Nastaliq text generous `line-height` (`1.95`–`2.2`) because Nastaliq descenders and ascenders extend far beyond standard Latin metrics.
- Use `toPersianDigits()` for visible page numbers, counts, and badges.

## 3D Visual & Performance Rules

- Renderer: `ACESFilmicToneMapping`, `PCFSoftShadowMap`, pixel ratio capped at `2`.
- Lighting: warm key candlelight + flickering candle point lights + cool Shiraz moonlight rim light + gentle front reading fill so gold embossing sparkles and poem ink stays sharp.
- Always generate procedural textures cleanly via `CanvasTexture` with `SRGBColorSpace` for albedo maps and `NoColorSpace` for bump/roughness maps.
- Respect `prefers-reduced-motion: reduce` for intro and open transitions.
- Keep `OrbitControls` bounded (`minDistance >= 2.15`, `maxPolarAngle < Math.PI / 2`) so the user can zoom in to read poetry or zoom out to admire the Yalda table without clipping below the tabletop.
- Properly dispose listeners, controls, environment textures, and renderer on teardown.
