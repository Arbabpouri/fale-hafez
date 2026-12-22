#!/usr/bin/env python3
"""
Build a verified, normalized, page-mapped, searchable Divan-e Hafez JSON book.

Sources:
- data/raw/falgir_hafez.json (MIT License, 0xramin/FalGir) — 495 ghazals, beyts, tabeer, natije
- data/raw/faals_db.json (mahmoud-eskandari/HafezFaalDatabase) — concise short interpretation matched by Jaccard similarity
- Optional Ganjoor API cat/24 metadata — ganjoorId, urlSlug, fullUrl (graceful fallback if offline)

Outputs:
- data/hafez_book.json
- data/hafez_index.md
"""

from __future__ import annotations

import json
import re
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW_FALGIR = ROOT / "data" / "raw" / "falgir_hafez.json"
RAW_FAALS = ROOT / "data" / "raw" / "faals_db.json"
OUT_JSON = ROOT / "data" / "hafez_book.json"
OUT_INDEX_MD = ROOT / "data" / "hafez_index.md"

PERSIAN_DIGITS = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")
ARABIC_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")

THEME_RULES: dict[str, list[str]] = {
    "عشق و دلدادگی": ["عشق", "عاشق", "معشوق", "دلدار", "محبت", "عاشقانه"],
    "صبر و امید": ["صبر", "شکیب", "امید", "انتظار", "تحمل", "بزودی", "به زودی"],
    "گشایش و موفقیت": ["موفق", "پیروز", "گشایش", "آسان", "بخت", "خوشبخت", "مقصود", "کام"],
    "توکل و معنویت": ["توکل", "خدا", "خداوند", "دعا", "نیایش", "ایمان", "دینداری"],
    "مشورت و تدبیر": ["مشورت", "خردمند", "تدبیر", "اندیشه", "احتیاط", "هوشیار", "تامل"],
    "سفر و حرکت": ["سفر", "مسافر", "سفرکرده", "راه", "هجرت", "دوری"],
    "وصال و دیدار": ["وصال", "دیدار", "ملاقات", "بازگشت", "برمی گردد", "بر می گردد", "یار"],
    "شادی و بشارت": ["شادی", "مژده", "خوشحال", "نیک", "مبارک", "جشن", "بشارت"],
    "ازدواج و پیوند": ["ازدواج", "همسر", "پیوند", "عقد"],
    "راز و پنهان‌داری": ["راز", "پنهان", "حسود", "حاسد", "بدگو"],
}


def to_persian_digits(value: int | str) -> str:
    return str(value).translate(PERSIAN_DIGITS)


def clean_display(text: str) -> str:
    """Lightly normalize Persian typography for display without altering poem meter."""
    if not text:
        return ""
    s = text.replace("\r\n", "\n").replace("\r", "\n")
    s = s.replace("ي", "ی").replace("ك", "ک")
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r" *\n *", "\n", s)
    return s.strip()


def normalize_search(text: str) -> str:
    """Aggressive normalization for forgiving Persian search matching."""
    if not text:
        return ""
    s = text.translate(ARABIC_DIGITS).lower()
    s = s.replace("\u200c", "").replace("\u200f", "").replace("\u200e", "")
    s = s.replace("ي", "ی").replace("ك", "ک").replace("ى", "ی")
    s = s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ٱ", "ا")
    s = s.replace("ۀ", "ه").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ی")
    s = re.sub(r"[\u064b-\u065f\u0670ـ]", "", s)
    s = re.sub(r"[،؛؟!.,:;\"'«»()\[\]{}\-–—/\\]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def word_set(text: str) -> set[str]:
    return {w for w in normalize_search(text).split() if len(w) > 1}


def parse_natije_items(natije: str) -> list[dict[str, object]]:
    """Split numbered interpretation points into structured items."""
    text = clean_display(natije)
    items: list[dict[str, object]] = []
    current_idx = None
    current_parts: list[str] = []

    line_pat = re.compile(r"^([۰-۹0-9]+)\s*[-–—.)]\s*(.+)$")
    for raw_line in text.split("\n"):
        line = raw_line.strip()
        if not line:
            continue
        m = line_pat.match(line)
        if m:
            if current_idx is not None and current_parts:
                items.append({
                    "index": current_idx,
                    "text": " ".join(current_parts).strip(),
                })
            current_idx = int(m.group(1).translate(ARABIC_DIGITS))
            current_parts = [m.group(2).strip()]
        else:
            if current_idx is None:
                current_idx = len(items) + 1
            current_parts.append(line)

    if current_idx is not None and current_parts:
        items.append({
            "index": current_idx,
            "text": " ".join(current_parts).strip(),
        })
    return items


def detect_rhyme_letter(first_mesra2: str) -> str:
    """Traditional last-letter section (باب) using the ending letter of the first beyt."""
    s = re.sub(r"[^ءاآبپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی]", "", normalize_search(first_mesra2))
    if not s:
        return "سایر"
    last = s[-1]
    if last in ("ا", "آ"):
        return "الف"
    return last


def detect_themes(tabeer: str, short_meaning: str) -> list[str]:
    blob = normalize_search(f"{tabeer} {short_meaning}")
    found = []
    for label, kws in THEME_RULES.items():
        if any(normalize_search(kw) in blob for kw in kws):
            found.append(label)
    return found[:4] if found else ["اندرز و حکمت"]


def fetch_ganjoor_map() -> dict[int, dict[str, object]]:
    """Fetch official Ganjoor IDs & slugs for Hafez ghazals (cat 24)."""
    url = "https://api.ganjoor.net/api/ganjoor/cat/24?poems=true&mainSections=false"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "fale-hafez-builder/1.0"})
        with urllib.request.urlopen(req, timeout=15) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
        poems = payload.get("cat", {}).get("poems", [])
        mapping: dict[int, dict[str, object]] = {}
        for p in poems:
            slug = p.get("urlSlug", "")
            m = re.fullmatch(r"sh(\d+)", slug)
            if not m:
                continue
            num = int(m.group(1))
            mapping[num] = {
                "ganjoorId": p.get("id"),
                "ganjoorSlug": slug,
                "ganjoorUrl": f"https://ganjoor.net/hafez/ghazal/{slug}",
                "excerpt": p.get("excerpt", ""),
            }
        return mapping
    except Exception as exc:
        print(f"Warning: Ganjoor metadata fetch skipped ({exc})")
        return {}


def main() -> None:
    if not RAW_FALGIR.exists() or not RAW_FAALS.exists():
        raise FileNotFoundError("Missing raw datasets in data/raw/.")

    with RAW_FALGIR.open(encoding="utf-8-sig") as f:
        falgir = json.load(f)
    with RAW_FAALS.open(encoding="utf-8-sig") as f:
        faals_db = json.load(f)

    ganjoor_map = fetch_ganjoor_map()

    # Precompute word sets for exact-safety matching of shortMeaning
    db_index = [
        (i, word_set(item.get("poem", "")), clean_display(item.get("interpretation", "")))
        for i, item in enumerate(faals_db)
    ]

    # Validate ghazal ordering
    falgir_sorted = sorted(falgir, key=lambda x: int(x["number"]))
    numbers = [int(g["number"]) for g in falgir_sorted]
    assert numbers == list(range(1, 496)), "Expected exact ghazal numbers 1..495"

    # Build deterministic physical book page layout:
    # Pages 1-2: Title & dedication front matter
    # Spread n (ghazal n): Right page = 2*n + 1 (poem), Left page = 2*n + 2 (meaning & interpretation)
    ghazals: list[dict[str, object]] = []
    match_scores: list[float] = []
    used_db_indices: set[int] = set()

    for g in falgir_sorted:
        num = int(g["number"])
        beyts = [
            {
                "index": idx + 1,
                "mesra1": clean_display(b["mesra1"]),
                "mesra2": clean_display(b["mesra2"]),
            }
            for idx, b in enumerate(g["beyts"])
            if b.get("mesra1", "").strip() or b.get("mesra2", "").strip()
        ]
        assert len(beyts) >= 3, f"Ghazal {num} has too few beyts"

        poem_lines = [f"{b['mesra1']}\n{b['mesra2']}" for b in beyts]
        poem_text = "\n".join(poem_lines)
        tabeer = clean_display(g.get("tabeer", ""))
        natije_raw = clean_display(g.get("natije", ""))
        natije_items = parse_natije_items(natije_raw)

        # Match concise interpretation by maximum word-set Jaccard similarity
        ws = word_set(poem_text)
        best_score, best_idx, best_interp = -1.0, -1, ""
        for idx, ds, interp in db_index:
            union = len(ws | ds)
            score = (len(ws & ds) / union) if union else 0.0
            if score > best_score:
                best_score, best_idx, best_interp = score, idx, interp

        short_meaning = best_interp if best_score >= 0.50 else ""
        if best_score >= 0.50:
            used_db_indices.add(best_idx)
        match_scores.append(best_score)

        first_line = beyts[0]["mesra1"]
        first_second = beyts[0]["mesra2"]
        poem_page = 2 * num + 1
        meaning_page = 2 * num + 2
        section_letter = detect_rhyme_letter(first_second)
        themes = detect_themes(tabeer, short_meaning)
        g_meta = ganjoor_map.get(num, {})

        search_blob = normalize_search(
            f"{num} {poem_page} {meaning_page} {first_line} {poem_text} {short_meaning} {tabeer} {natije_raw} {' '.join(themes)}"
        )

        ghazals.append({
            "number": num,
            "numberFa": to_persian_digits(num),
            "title": f"غزل شمارهٔ {to_persian_digits(num)}",
            "opening": first_line,
            "spreadIndex": num,
            "poemPage": poem_page,
            "meaningPage": meaning_page,
            "pageRangeLabel": f"صفحهٔ {to_persian_digits(poem_page)} تا {to_persian_digits(meaning_page)}",
            "sectionLetter": section_letter,
            "beytCount": len(beyts),
            "beyts": beyts,
            "poemText": poem_text,
            "shortMeaning": short_meaning,
            "tabeer": tabeer,
            "natije": natije_raw,
            "natijeItems": natije_items,
            "themes": themes,
            "matchConfidence": round(best_score, 3),
            "ganjoorId": g_meta.get("ganjoorId"),
            "ganjoorUrl": g_meta.get("ganjoorUrl"),
            "searchText": search_blob,
        })

    book = {
        "meta": {
            "title": "دیوان خواجه شمس‌الدین محمد حافظ شیرازی",
            "shortTitle": "دیوان حافظ",
            "poet": "خواجه شمس‌الدین محمد حافظ شیرازی (لسان‌الغیب)",
            "schemaVersion": "1.0.0",
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "ghazalCount": len(ghazals),
            "totalBeyts": sum(g["beytCount"] for g in ghazals),
            "frontMatterPages": [
                {"page": 1, "role": "title", "title": "دیوان حافظ شیرازی"},
                {"page": 2, "role": "dedication", "title": "فاتحه و صلوات نثار روح حافظ"},
            ],
            "totalPages": 2 + len(ghazals) * 2,
            "pageLayout": "هر غزل یک گشودگی کامل دوصفحه‌ای دارد: صفحهٔ راست (فرد) متن کامل غزل و صفحهٔ چپ (زوج) معنی و تعبیر فال.",
            "sources": [
                {
                    "name": "0xramin/FalGir (hafez.json)",
                    "license": "MIT",
                    "usage": "متن غزلیات، تعبیر و نتیجه تفأل",
                },
                {
                    "name": "mahmoud-eskandari/HafezFaalDatabase (Faals.json)",
                    "usage": "معنی و تعبیر کوتاه تطبیق‌یافته با شاخص شباهت ژاکارد",
                },
                {
                    "name": "Ganjoor API (cat/24)",
                    "usage": "شناسه و پیوند رسمی گنجور",
                    "matchedCount": len(ganjoor_map),
                },
            ],
            "stats": {
                "shortMeaningMatched": sum(1 for g in ghazals if g["shortMeaning"]),
                "uniqueShortMeaningsUsed": len(used_db_indices),
                "minMatchConfidence": round(min(match_scores), 3),
                "avgMatchConfidence": round(sum(match_scores) / len(match_scores), 3),
                "minBeyts": min(g["beytCount"] for g in ghazals),
                "maxBeyts": max(g["beytCount"] for g in ghazals),
                "emptyTabeer": sum(1 for g in ghazals if not g["tabeer"]),
                "emptyNatije": sum(1 for g in ghazals if not g["natije"]),
            },
        },
        "ghazals": ghazals,
    }

    OUT_JSON.write_text(json.dumps(book, ensure_ascii=False, indent=2), encoding="utf-8")

    # Write human-readable searchable Markdown catalog
    md_lines = [
        "# فهرست کامل و قابل جستجوی دیوان حافظ",
        "",
        f"- **تعداد غزلیات:** {to_persian_digits(len(ghazals))} غزل",
        f"- **مجموع ابیات:** {to_persian_digits(book['meta']['totalBeyts'])} بیت",
        f"- **تعداد صفحات کتاب:** {to_persian_digits(book['meta']['totalPages'])} صفحه (صفحات ۱ و ۲ مقدمه و فاتحه)",
        f"- **منبع ساختاریافته اصلی:** [`hafez_book.json`](./hafez_book.json)",
        "",
        "| غزل | صفحات (راست/چپ) | باب | ابیات | مطلع غزل | خلاصهٔ معنی و تعبیر |",
        "|---:|:---:|:---:|---:|---|---|",
    ]
    for g in ghazals:
        summary = (g["shortMeaning"] or g["tabeer"]).replace("\n", " ")
        if len(summary) > 105:
            summary = summary[:105].rsplit(" ", 1)[0] + "…"
        md_lines.append(
            f"| {g['numberFa']} | {to_persian_digits(g['poemPage'])}–{to_persian_digits(g['meaningPage'])} "
            f"| {g['sectionLetter']} | {to_persian_digits(g['beytCount'])} "
            f"| {g['opening']} | {summary} |"
        )
    OUT_INDEX_MD.write_text("\n".join(md_lines) + "\n", encoding="utf-8")

    print(f"Built {OUT_JSON} ({OUT_JSON.stat().st_size / 1024:.1f} KB)")
    print(f"Built {OUT_INDEX_MD} ({OUT_INDEX_MD.stat().st_size / 1024:.1f} KB)")
    print("Stats:", json.dumps(book["meta"]["stats"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
