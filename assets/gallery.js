for (const gallery of document.querySelectorAll('[data-gallery]')) {
  const slides = [...gallery.querySelectorAll('[data-slide]')];
  const dots = [...gallery.querySelectorAll('[data-to]')];
  const status = gallery.querySelector('[data-gallery-status]');
  const controls = gallery.querySelector('[data-gallery-controls]');
  let active = 0;
  let touchStart = null;

  function show(index) {
    active = (index + slides.length) % slides.length;
    for (const [position, slide] of slides.entries()) {
      slide.dataset.active = String(position === active);
    }
    for (const [position, dot] of dots.entries()) {
      dot.setAttribute('aria-pressed', String(position === active));
    }
    status.textContent = slides[active].querySelector('h1, h2, h3').textContent;
  }

  gallery.querySelector('[data-prev]').addEventListener('click', () => show(active - 1));
  gallery.querySelector('[data-next]').addEventListener('click', () => show(active + 1));
  for (const [index, dot] of dots.entries()) dot.addEventListener('click', () => show(index));
  gallery.addEventListener('keydown', event => {
    if (!gallery.querySelector('[data-next]').getClientRects().length) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(active + (event.key === 'ArrowRight' ? 1 : -1));
  });
  gallery.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch') touchStart = { x: event.clientX, y: event.clientY };
  });
  gallery.addEventListener('pointerup', event => {
    if (!touchStart) return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) show(active + (dx < 0 ? 1 : -1));
  });
  gallery.addEventListener('pointercancel', () => { touchStart = null; });
  show(0);
  if (controls) controls.hidden = false;
}
