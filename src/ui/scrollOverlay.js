/**
 * Controls the deer-skin parchment scroll overlay (طومار پوست آهو).
 */
export function createScrollOverlay({ onConfirm }) {
  const overlay = document.getElementById('scroll-overlay');
  const button = document.getElementById('btn-gave-fatiha');
  let isOpen = false;

  function show() {
    if (isOpen) return;
    isOpen = true;
    overlay.hidden = false;
    overlay.classList.remove('is-closing');
    // Force layout flush so CSS transitions animate cleanly
    void overlay.offsetWidth;
    overlay.classList.add('is-visible');
    requestAnimationFrame(() => {
      overlay.classList.add('is-unrolled');
    });
    button.focus({ preventScroll: true });
  }

  function hide() {
    if (!isOpen) return;
    isOpen = false;
    overlay.classList.remove('is-unrolled');
    overlay.classList.add('is-closing');
    setTimeout(() => {
      overlay.classList.remove('is-visible', 'is-closing');
      overlay.hidden = true;
    }, 620);
  }

  button.addEventListener('click', () => {
    hide();
    if (typeof onConfirm === 'function') {
      onConfirm();
    }
  });

  return { show, hide, isOpen: () => isOpen };
}
