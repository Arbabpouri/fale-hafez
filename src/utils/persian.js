const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

/**
 * Convert Latin digits to Persian digits for authentic RTL display.
 * @param {number|string} value
 * @returns {string}
 */
export function toPersianDigits(value) {
  return String(value).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

/**
 * Convert Persian/Arabic-Indic digits back to ASCII digits.
 * @param {string} text
 * @returns {string}
 */
export function toLatinDigits(text) {
  return String(text)
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660));
}

/**
 * Forgiving Persian normalization matching scripts/build_hafez_book.py.
 * @param {string} text
 * @returns {string}
 */
export function normalizePersian(text) {
  if (!text) return '';
  return toLatinDigits(text)
    .toLowerCase()
    .replace(/[\u200c\u200e\u200f]/g, '')
    .replace(/[يیىئ]/g, 'ی')
    .replace(/[كک]/g, 'ک')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ۀة]/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/[\u064b-\u065f\u0670ـ]/g, '')
    .replace(/[،؛؟!.,:;"'«»()\[\]{}\-–—/\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
