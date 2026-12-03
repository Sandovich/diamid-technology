function hairline(figure) {
  const region = document.querySelector('[data-figure="' + figure.name + '"]');
  if (!region) return;
  const stage = region.querySelector('.instrument-stage');
  const buttons = Array.from(region.querySelectorAll('[data-part]'));
  const notes = Array.from(region.querySelectorAll('[data-part-note]'));
  HL.inject(document);
  stage.dataset.hairline = figure.name;
  stage.setAttribute('aria-label', figure.means);
  const svg = HL.mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
  const read = {
    set textContent(label) {
      const index = buttons.findIndex(button => button.textContent === label);
      if (index < 0) return;
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)));
      notes.forEach((note, i) => { note.hidden = index !== i; });
    }
  };
  stage.hidden = false;
  const handle = figure.mount({stage, svg, read}, figure.range[1]);
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => handle.choose(index));
    button.hidden = false;
  });
  handle.choose(0);
}
