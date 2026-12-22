import { normalizePersian, toLatinDigits } from '../utils/persian.js';

/**
 * In-memory searchable repository backed by data/hafez_book.json.
 */
export class HafezStore {
  constructor() {
    this.meta = null;
    this.ghazals = [];
    this.themes = [];
    this.byNumber = new Map();
  }

  async load(url = './data/hafez_book.json') {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`خطا در بارگذاری دیوان حافظ (${res.status})`);
    }
    const payload = await res.json();
    this.meta = payload.meta;
    this.ghazals = payload.ghazals;

    const themeSet = new Set();
    for (const g of this.ghazals) {
      this.byNumber.set(g.number, g);
      for (const t of g.themes || []) themeSet.add(t);
    }
    this.themes = Array.from(themeSet).sort((a, b) => a.localeCompare(b, 'fa'));
    return this;
  }

  get count() {
    return this.ghazals.length;
  }

  getByNumber(number) {
    const clamped = Math.max(1, Math.min(this.count, Math.round(number)));
    return this.byNumber.get(clamped) || this.ghazals[0];
  }

  getByPage(pageNumber) {
    const p = Math.round(pageNumber);
    if (p <= 3) return this.ghazals[0];
    const spread = Math.floor((p - 1) / 2);
    return this.getByNumber(spread);
  }

  /**
   * Map a normalized finger position t in [0, 1] along the closed book edge to a ghazal.
   * t = 0 -> front (ghazal 1, page 3); t = 1 -> back (ghazal 495, page 991).
   */
  getByEdgeFraction(t) {
    const clamped = Math.max(0, Math.min(1, t));
    const idx = Math.min(this.count - 1, Math.floor(clamped * this.count));
    return this.ghazals[idx];
  }

  /**
   * Fast forgiving search over ghazal numbers, pages, poems, meanings, and themes.
   */
  search(rawQuery = '', theme = '') {
    const query = rawQuery.trim();
    const numeric = /^\s*[۰-۹٠-٩0-9]+\s*$/.test(query)
      ? Number(toLatinDigits(query))
      : null;

    let pool = theme
      ? this.ghazals.filter((g) => (g.themes || []).includes(theme))
      : this.ghazals;

    if (!query) return pool;

    if (numeric && Number.isFinite(numeric)) {
      const exactHits = pool.filter(
        (g) =>
          g.number === numeric ||
          g.poemPage === numeric ||
          g.meaningPage === numeric
      );
      if (exactHits.length) return exactHits;
    }

    const norm = normalizePersian(query);
    if (!norm) return pool;
    const tokens = norm.split(' ').filter(Boolean);
    return pool.filter((g) => tokens.every((tk) => g.searchText.includes(tk)));
  }
}
