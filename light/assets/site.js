const mobileMenu = document.querySelector('.mobile-menu');
const navGroups = [...document.querySelectorAll('.nav-group')];
for (const group of navGroups) {
  group.addEventListener('toggle', () => {
    if (!group.open) return;
    for (const other of navGroups) {
      if (other !== group && other.parentElement === group.parentElement) other.open = false;
    }
  });
  group.addEventListener('keydown', event => {
    if (event.key === 'Escape' && group.open) {
      event.stopPropagation();
      group.open = false;
      group.querySelector('summary').focus();
    }
  });
}
mobileMenu.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobileMenu.open) {
    mobileMenu.open = false;
    mobileMenu.querySelector('summary').focus();
  }
});
document.addEventListener('click', event => {
  for (const group of navGroups) {
    if (group.open && !group.contains(event.target)) group.open = false;
  }
  if (mobileMenu.open && !mobileMenu.contains(event.target)) mobileMenu.open = false;
});

if (document.querySelector('.chart')) {
  const chart = document.querySelector('.chart');
    const buttons = [...document.querySelectorAll('[data-mode]')];
    let chartMode = 'signal';

    function drawChart() {
      const { width, height } = chart.getBoundingClientRect();
      if (!width || !height) return;
      const ratio = window.devicePixelRatio || 1;
      chart.width = Math.round(width * ratio);
      chart.height = Math.round(height * ratio);
      const context = chart.getContext('2d');
      context.scale(ratio, ratio);
      context.beginPath();
      for (let column = 1; column < 10; column++) {
        const x = width * column / 10;
        context.moveTo(x, 0);
        context.lineTo(x, height);
      }
      for (let row = 1; row < 6; row++) {
        const y = height * row / 6;
        context.moveTo(0, y);
        context.lineTo(width, y);
      }
    context.strokeStyle = '#dcd7ec';
      context.stroke();
      context.beginPath();
      for (let step = 0; step <= 220; step++) {
        const t = step / 220;
        const value = chartMode === 'signal'
          ? .48 + .16 * Math.sin(t * 34) + .061 * Math.sin(t * 88) + .016 * Math.sin(t * 269)
          : .14 + .66 * t + .025 * Math.sin(t * 10);
        context.lineTo(7 + t * (width - 14), height * (1 - value));
      }
      context.lineWidth = 2;
    context.strokeStyle = '#5133be';
      context.stroke();
    }

    for (const button of buttons) {
      button.addEventListener('click', () => {
        chartMode = button.dataset.mode;
        for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
        const signalMode = chartMode === 'signal';
        document.getElementById('chart-series').textContent = signalMode ? 'Амплитуда, усл. ед.' : 'Результат, усл. ед.';
        document.getElementById('chart-axis').textContent = signalMode ? 'Время →' : 'Номер измерения →';
        chart.setAttribute('aria-label', signalMode ? 'График условного сигнала во времени' : 'График условных результатов серии измерений');
        drawChart();
      });
    }
    new ResizeObserver(drawChart).observe(chart);
    drawChart();
}

const composer = document.getElementById('compose');
const copyEmail = document.getElementById('copy-email');
if (copyEmail) {
  const emailLink = document.getElementById('email-link');
  const emailStatus = document.getElementById('copy-email-status');
  copyEmail.hidden = false;
  copyEmail.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(emailLink.textContent);
      emailStatus.textContent = 'Адрес скопирован.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(emailLink);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      emailStatus.textContent = 'Адрес выделен. Скопируйте его с клавиатуры или через меню.';
    }
  });
}
if (composer) {
  const form = document.getElementById('project-form');
  const draft = document.getElementById('draft-text');
  const status = document.getElementById('draft-status');
  const draftLink = document.getElementById('draft-link');
  const draftOutput = document.getElementById('draft-output');

  composer.hidden = false;
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const description = String(data.get('description')).trim();
    if (!description) {
      const input = document.getElementById('project-description');
      input.setCustomValidity('Опишите измерительную задачу.');
      input.reportValidity();
      return;
    }

    const name = String(data.get('name')).trim();
    const topic = String(data.get('topic'));
    const message = ['Добрый день!', '', 'Направление — ' + topic, '', description];
    if (name) message.push('', name);
    draft.value = message.join('\n');

    const email = document.getElementById('email-link').getAttribute('href');
    const subjectLink = email + '?subject=' + encodeURIComponent(topic);
    const messageLink = subjectLink + '&body=' + encodeURIComponent(draft.value);
    const fitsInLink = messageLink.length <= 1800;
    draftLink.href = fitsInLink ? messageLink : subjectLink;
    draftOutput.hidden = false;
    status.textContent = fitsInLink ? '' : 'Скопируйте текст черновика и вставьте в письмо.';
    draftLink.focus();
  });
  form.addEventListener('input', event => {
    if (event.target.id === 'project-description') event.target.setCustomValidity('');
    draftOutput.hidden = true;
  });
  document.getElementById('copy-draft').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(draft.value);
      status.textContent = 'Текст скопирован.';
    } catch {
      draft.focus();
      draft.select();
      status.textContent = 'Текст выделен. Скопируйте его с клавиатуры или через меню.';
    }
  });
}
