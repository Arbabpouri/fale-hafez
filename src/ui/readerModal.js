import { toPersianDigits } from '../utils/persian.js';

/**
 * Full-detail parchment reader modal displaying complete ghazal verses,
 * short meaning, tabeer, themes, and all numbered natije interpretations.
 */
export function createReaderModal({ onToast }) {
  const modal = document.getElementById('reader-modal');
  const backdrop = document.getElementById('reader-backdrop');
  const btnClose = document.getElementById('btn-close-reader');
  const btnCopy = document.getElementById('btn-copy-faal');

  const metaEl = document.getElementById('reader-page-meta');
  const titleEl = document.getElementById('reader-title');
  const beytsEl = document.getElementById('reader-beyts');
  const themesEl = document.getElementById('reader-themes');
  const shortEl = document.getElementById('reader-short-meaning');
  const tabeerEl = document.getElementById('reader-tabeer');
  const natijeEl = document.getElementById('reader-natije-list');

  let activeGhazal = null;

  function open(ghazal) {
    if (!ghazal) return;
    activeGhazal = ghazal;

    metaEl.textContent = `${ghazal.pageRangeLabel} • باب «${ghazal.sectionLetter}» • ${toPersianDigits(ghazal.beytCount)} بیت`;
    titleEl.textContent = ghazal.title;

    beytsEl.innerHTML = '';
    for (const b of ghazal.beyts) {
      const row = document.createElement('div');
      row.className = 'reader-beyt';
      const m1 = document.createElement('span');
      m1.textContent = b.mesra1;
      const m2 = document.createElement('span');
      m2.textContent = b.mesra2;
      row.append(m1, m2);
      beytsEl.appendChild(row);
    }

    themesEl.innerHTML = '';
    for (const t of ghazal.themes || []) {
      const chip = document.createElement('span');
      chip.className = 'theme-chip';
      chip.textContent = t;
      themesEl.appendChild(chip);
    }

    shortEl.textContent = ghazal.shortMeaning || ghazal.tabeer;
    tabeerEl.textContent = ghazal.tabeer;

    natijeEl.innerHTML = '';
    const items = ghazal.natijeItems?.length
      ? ghazal.natijeItems
      : [{ index: 1, text: ghazal.natije }];
    for (const item of items) {
      const li = document.createElement('li');
      li.textContent = item.text;
      natijeEl.appendChild(li);
    }

    modal.hidden = false;
  }

  function close() {
    modal.hidden = true;
  }

  btnCopy.addEventListener('click', async () => {
    if (!activeGhazal) return;
    const text = [
      `${activeGhazal.title} (${activeGhazal.pageRangeLabel})`,
      '',
      activeGhazal.poemText,
      '',
      `معنی و خلاصه: ${activeGhazal.shortMeaning || ''}`,
      '',
      `تعبیر فال: ${activeGhazal.tabeer}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      if (typeof onToast === 'function') onToast('متن غزل و تعبیر کپی شد.');
    } catch {
      if (typeof onToast === 'function') onToast('دسترسی به کلیپ‌بورد در دسترس نیست.');
    }
  });

  backdrop.addEventListener('click', close);
  btnClose.addEventListener('click', close);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) close();
  });

  return { open, close, isOpen: () => !modal.hidden };
}
