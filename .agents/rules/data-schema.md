---
description: Exact schema, page numbering formula, and Persian normalization rules for data/hafez_book.json.
---

# Data Schema & Verification Rules

## Page Mapping Formula

- Front matter:
  - Page `1` — Title page (`دیوان حافظ شیرازی`)
  - Page `2` — Dedication (`فاتحه و صلوات نثار روح حافظ`)
- Ghazal `n` (`1 ≤ n ≤ 495`):
  - `spreadIndex = n`
  - `poemPage = 2 * n + 1` (Right page, odd)
  - `meaningPage = 2 * n + 2` (Left page, even)
- Total pages: `992` (Ghazal 495 spans pages `991–992`).

## Required Fields per Ghazal

- `number`, `numberFa`, `title`, `opening`
- `spreadIndex`, `poemPage`, `meaningPage`, `pageRangeLabel`
- `sectionLetter` (باب قافیه), `beytCount`, `beyts` (`[{ index, mesra1, mesra2 }]`), `poemText`
- `shortMeaning` (matched 1-to-1 from `Faals.json` via Jaccard ≥ `0.50`)
- `tabeer`, `natije`, `natijeItems` (`[{ index, text }]`)
- `themes`, `matchConfidence`, `ganjoorId`, `ganjoorUrl`, `searchText`

## Normalization Parity

`src/utils/persian.js:normalizePersian` and `scripts/build_hafez_book.py:normalize_search` must remain equivalent:
- Convert Persian/Arabic-Indic digits to ASCII digits for numeric search.
- Strip ZWNJ (`\u200c`), directional marks, diacritics, and tatweel.
- Fold Arabic variants (`ي/ى/ئ → ی`, `ك → ک`, `أ/إ/آ/ٱ → ا`, `ۀ/ة → ه`, `ؤ → و`).
- Keep `poemText` and `beyts` display strings clean without stripping meter-critical spelling.

## Regeneration

```bash
python3 scripts/build_hafez_book.py
python3 scripts/search_hafez.py --query "شب یلدا"
```

Verify after regenerating:
- Exactly `495` ghazals numbered `1..495`
- `0` empty `tabeer`, `0` empty `natije`
- `shortMeaningMatched === 495` and `minMatchConfidence >= 0.50`
