const screenLinks = document.querySelectorAll('[data-screen-preview]');

if (screenLinks.length && typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
  const preview = document.createElement('dialog');
  preview.className = 'screen-dialog';
  preview.setAttribute('aria-labelledby', 'screen-title');
  preview.innerHTML = `
    <header>
      <h2 id="screen-title"></h2>
      <form method="dialog"><button class="button secondary small" autofocus>Закрыть</button></form>
    </header>
    <img alt="">
    <p></p>
  `;
  document.body.append(preview);

  const title = preview.querySelector('h2');
  const screenshot = preview.querySelector('img');
  const description = preview.querySelector('p');
  let trigger;

  for (const link of screenLinks) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      title.textContent = link.dataset.screenTitle;
      screenshot.src = link.href;
      description.textContent = link.dataset.screenPreview;
      preview.showModal();
    });
  }
  preview.addEventListener('close', () => trigger?.focus({ preventScroll: true }));
}
