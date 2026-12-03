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

const trace = document.querySelector('.hero-trace canvas');
if (trace) {
  const drawTrace = () => {
    const { width, height } = trace.getBoundingClientRect();
    if (!width || !height) return;
    const ratio = window.devicePixelRatio || 1;
    trace.width = Math.round(width * ratio);
    trace.height = Math.round(height * ratio);
    const context = trace.getContext('2d');
    context.scale(ratio, ratio);
    context.beginPath();
    for (let step = 0; step <= 150; step++) {
      const time = step / 150;
      const envelope = Math.exp(-((time - .53) ** 2) / .037);
      const signal = .51 + (.036 + .35 * envelope) * Math.sin(time * 61) + .033 * Math.sin(time * 129);
      context.lineTo(step * width / 150, Math.min(height - 2, Math.max(2, height * (1 - signal))));
    }
    context.lineWidth = 1.6;
    context.strokeStyle = '#0cabf0';
    context.stroke();
  };
  new ResizeObserver(drawTrace).observe(trace);
  drawTrace();
}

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
    context.strokeStyle = '#323b62';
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
    context.strokeStyle = '#0cabf0';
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

if (document.getElementById('compose')) {
  const dialog = document.getElementById('compose');
    const opener = document.getElementById('open-compose');
    const form = document.getElementById('project-form');
    const draft = document.getElementById('draft-text');
    const status = document.getElementById('draft-status');

    if (typeof dialog.showModal === 'function') {
      opener.hidden = false;
      opener.addEventListener('click', () => dialog.showModal());
    }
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
      document.getElementById('draft-link').href = fitsInLink ? messageLink : subjectLink;
      document.getElementById('draft-output').hidden = false;
      status.textContent = fitsInLink ? '' : 'Скопируйте текст черновика и вставьте в письмо.';
      document.getElementById('draft-link').focus();
    });
    form.addEventListener('input', event => {
      if (event.target.id === 'project-description') event.target.setCustomValidity('');
      document.getElementById('draft-output').hidden = true;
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
