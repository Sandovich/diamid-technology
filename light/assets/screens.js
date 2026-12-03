const previewTriggers = document.querySelectorAll('[data-preview]');

if (previewTriggers.length && typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
  const preview = document.createElement('dialog');
  preview.className = 'screen-dialog';
  preview.setAttribute('aria-labelledby', 'screen-title');
  preview.innerHTML = `
    <header>
      <h2 id="screen-title"></h2>
      <form method="dialog"><button class="button secondary small" autofocus>Закрыть</button></form>
    </header>
    <div class="preview-content"></div>
  `;
  document.body.append(preview);

  const title = preview.querySelector('h2');
  const content = preview.querySelector('.preview-content');
  let trigger;
  let observer;

  for (const button of previewTriggers) {
    button.hidden = false;
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => {
      const source = button.closest('.light-preview').querySelector('.measurement-demo, .drawing');
      trigger = button;
      title.textContent = button.dataset.preview;
      const enlarged = source.cloneNode(true);
      const panelHeader = enlarged.querySelector('.demo-header');
      if (panelHeader) {
        panelHeader.querySelector('strong')?.remove();
        panelHeader.hidden = !panelHeader.childElementCount;
      }
      content.replaceChildren(enlarged);
      preview.showModal();
      observer = new ResizeObserver(entries => {
        for (const { target } of entries) {
          if (target.matches('.drawing')) paintDrawing(target);
          if (target.matches('.demo-chart')) paintMeasurement(target);
        }
      });
      for (const canvas of content.querySelectorAll('canvas')) observer.observe(canvas);
    });
  }
  preview.addEventListener('close', () => {
    observer?.disconnect();
    content.replaceChildren();
    trigger?.focus({ preventScroll: true });
  });
}
