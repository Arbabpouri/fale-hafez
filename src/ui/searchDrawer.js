import { toPersianDigits } from '../utils/persian.js';

/**
 * Searchable Divan-e Hafez drawer allowing instant search by ghazal number,
 * exact page number, poem text, meaning, or theme.
 */
export function createSearchDrawer({ store, onSelectGhazal }) {
  const drawer = document.getElementById('search-drawer');
  const btnOpen = document.getElementById('btn-search');
  const btnClose = document.getElementById('btn-close-search');
  const input = document.getElementById('search-input');
  const themeSelect = document.getElementById('theme-filter');
  const countEl = document.getElementById('search-count');
  const listEl = document.getElementById('search-results');

  let populated = false;

  function ensureThemes() {
    if (populated) return;
    populated = true;
    for (const theme of store.themes) {
      const opt = document.createElement('option');
      opt.value = theme;
      opt.textContent = theme;
      themeSelect.appendChild(opt);
    }
  }

  function render() {
    ensureThemes();
    const hits = store.search(input.value, themeSelect.value);
    countEl.textContent = `${toPersianDigits(hits.length)} غزل`;

    const frag = document.createDocumentFragment();
    const maxRender = 140; // Fast DOM rendering while searching narrows all 495 instantly
    for (const g of hits.slice(0, maxRender)) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-item';

      const snippet = (g.shortMeaning || g.tabeer || '').slice(0, 120);
      const topRow = document.createElement('div');
      topRow.className = 'search-item-top';
      const titleSpan = document.createElement('span');
      titleSpan.className = 'search-item-title';
      titleSpan.textContent = g.title;
      const pageSpan = document.createElement('span');
      pageSpan.className = 'search-item-pages';
      pageSpan.textContent = `ص ${toPersianDigits(g.poemPage)}`;
      topRow.append(titleSpan, pageSpan);

      const openingDiv = document.createElement('div');
      openingDiv.className = 'search-item-opening';
      openingDiv.textContent = g.opening;

      const snippetDiv = document.createElement('div');
      snippetDiv.className = 'search-item-snippet';
      snippetDiv.textContent = snippet;

      btn.append(topRow, openingDiv, snippetDiv);
      btn.addEventListener('click', () => {
        close();
        if (typeof onSelectGhazal === 'function') {
          onSelectGhazal(g);
        }
      });
      li.appendChild(btn);
      frag.appendChild(li);
    }

    if (hits.length === 0) {
      const empty = document.createElement('li');
      empty.style.cssText = 'text-align:center; padding: 28px 12px; color: rgba(248,238,216,0.65); font-size:0.86rem;';
      empty.textContent = 'نتیجه‌ای یافت نشد. واژهٔ کوتاه‌تری یا شماره صفحه (۳ تا ۹۹۲) را امتحان کنید.';
      frag.appendChild(empty);
    } else if (hits.length > maxRender) {
      const more = document.createElement('li');
      more.style.cssText = 'text-align:center; padding: 12px; color: rgba(223,192,122,0.8); font-size:0.78rem;';
      more.textContent = `نمایش ${toPersianDigits(maxRender)} غزل نخست — برای دیدن سایر غزل‌ها جستجو را دقیق‌تر کنید.`;
      frag.appendChild(more);
    }

    listEl.innerHTML = '';
    listEl.appendChild(frag);
  }

  function open() {
    drawer.hidden = false;
    document.body.classList.add('search-drawer-open');
    render();
    setTimeout(() => input.focus(), 60);
  }

  function close() {
    drawer.hidden = true;
    document.body.classList.remove('search-drawer-open');
  }

  let debounceTimer = null;
  input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(render, 120);
  });
  themeSelect.addEventListener('change', render);
  btnOpen.addEventListener('click', open);
  btnClose.addEventListener('click', close);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !drawer.hidden) close();
  });

  return { open, close, render };
}
