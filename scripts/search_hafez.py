#!/usr/bin/env python3
"""
CLI search utility for data/hafez_book.json.

Examples:
  python3 scripts/search_hafez.py --ghazal 1
  python3 scripts/search_hafez.py --page 15
  python3 scripts/search_hafez.py --query "شب یلدا"
  python3 scripts/search_hafez.py --query "الا یا ایها الساقی"
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

BOOK_PATH = Path(__file__).resolve().parent.parent / "data" / "hafez_book.json"
ARABIC_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")


def norm(text: str) -> str:
    s = text.translate(ARABIC_DIGITS).lower()
    s = s.replace("\u200c", "").replace("ي", "ی").replace("ك", "ک").replace("ى", "ی")
    s = s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا")
    s = s.replace("ۀ", "ه").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ی")
    s = re.sub(r"[\u064b-\u065f\u0670ـ]", "", s)
    s = re.sub(r"[،؛؟!.,:;\"'«»()\[\]{}\-–—/\\]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def print_ghazal(g: dict[str, object], full: bool = True) -> None:
    print(f"\n═══ {g['title']} ({g['pageRangeLabel']}) | باب «{g['sectionLetter']}» | {g['beytCount']} بیت ═══")
    if full:
        for b in g["beyts"]:
            print(f"  {b['mesra1']}    /    {b['mesra2']}")
        if g.get("shortMeaning"):
            print(f"\n• معنی و تعبیر کوتاه:\n  {g['shortMeaning']}")
        print(f"\n• تعبیر فال:\n  {g['tabeer']}")
        print(f"\n• کلیدواژه‌ها: {'، '.join(g.get('themes', []))}")
        if g.get("ganjoorUrl"):
            print(f"• گنجور: {g['ganjoorUrl']}")
    else:
        print(f"  مطلع: {g['opening']}")
        summary = g.get("shortMeaning") or g.get("tabeer", "")
        print(f"  تعبیر: {summary[:120]}…")


def main() -> None:
    parser = argparse.ArgumentParser(description="Searchable Divan-e Hafez CLI")
    parser.add_argument("--ghazal", "-g", type=int, help="Exact ghazal number (1..495)")
    parser.add_argument("--page", "-p", type=int, help="Exact physical book page number (1..992)")
    parser.add_argument("--query", "-q", type=str, help="Search text in poem, tabeer, or themes")
    parser.add_argument("--limit", "-l", type=int, default=10, help="Max results for --query")
    args = parser.parse_args()

    with BOOK_PATH.open(encoding="utf-8") as f:
        book = json.load(f)

    ghazals = book["ghazals"]

    if args.ghazal is not None:
        match = next((g for g in ghazals if g["number"] == args.ghazal), None)
        if not match:
            print(f"غزل شماره {args.ghazal} یافت نشد (۱ تا ۴۹۵).")
            return
        print_ghazal(match, full=True)
        return

    if args.page is not None:
        if args.page in (1, 2):
            fm = next(x for x in book["meta"]["frontMatterPages"] if x["page"] == args.page)
            print(f"صفحهٔ {args.page}: {fm['title']} ({fm['role']})")
            return
        match = next((g for g in ghazals if args.page in (g["poemPage"], g["meaningPage"])), None)
        if not match:
            print(f"صفحه {args.page} خارج از محدوده کتاب (۱ تا {book['meta']['totalPages']}) است.")
            return
        print_ghazal(match, full=True)
        return

    if args.query:
        q = norm(args.query)
        tokens = q.split()
        hits = [g for g in ghazals if all(t in g["searchText"] for t in tokens)]
        print(f"تعداد نتایج برای «{args.query}»: {len(hits)}")
        for g in hits[: args.limit]:
            print_ghazal(g, full=len(hits) == 1)
        return

    print(f"{book['meta']['title']} — {book['meta']['ghazalCount']} غزل، {book['meta']['totalPages']} صفحه.")
    print("برای جستجو از --ghazal یا --page یا --query استفاده کنید.")


if __name__ == "__main__":
    main()
