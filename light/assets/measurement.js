const acquisitionRate = 20;
const positionSamples = Array.from({ length: 10 * acquisitionRate + 1 }, (_, index) => {
  const time = index / acquisitionRate;
  const fraction = Math.max(0, Math.min(1, (time - 2) / 4));
  const noise = .075 * Math.sin(2 * Math.PI * 1.5 * time) + .052 * Math.sin(2 * Math.PI * 4 * time);
  return [time, 1.24 * fraction + noise];
});

function averageInWindow(samples, start, end) {
  const window = samples.filter(([time]) => time >= start && time < end);
  return window.reduce((sum, [, value]) => sum + value, 0) / window.length;
}

const filteredPosition = positionSamples.map(([time], index, samples) => {
  const window = samples.slice(Math.max(0, index - 2), index + 3);
  return [time, window.reduce((sum, [, value]) => sum + value, 0) / window.length];
});

const positionAxis = {
  x: [0, 10], y: [-.2, 1.6], xTicks: [0, 2, 4, 6, 8, 10], yTicks: [0, .5, 1, 1.5],
  windows: [[0, 2], [8, 10]]
};
const positionSeries = [
  { samples: positionSamples, color: '#5039bf', dash: [3, 3], width: 1.3 },
  { samples: filteredPosition, color: '#007795', width: 2 }
];

const offsetByReference = [.01, -.02, .03, .02, -.01];
const referenceSamples = offsetByReference.flatMap((offset, index) =>
  Array.from({ length: 2 * acquisitionRate }, (_, sampleIndex) => {
    const time = sampleIndex / acquisitionRate;
    return [index * 2 + time, index + offset + .022 * Math.sin(2 * Math.PI * 3 * time)];
  })
);
const referencePoints = offsetByReference.map((_, reference) => {
  const average = averageInWindow(referenceSamples, reference * 2 + .5, reference * 2 + 1.5);
  return { reference, average, deviation: average - reference };
});

const referenceSignalAxis = {
  x: [0, 10], y: [-.22, 4.25], xTicks: [0, 2, 4, 6, 8, 10], yTicks: [0, 1, 2, 3, 4]
};
const referenceResultAxis = {
  x: [-.25, 4.25], y: [-.048, .048], xTicks: [0, 1, 2, 3, 4], yTicks: [-.04, -.02, 0, .02, .04]
};
const axisNumber = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const tableNumber = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function paintMeasurement(canvas) {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d');
  if (!context) return;
  context.scale(ratio, ratio);
  const font = getComputedStyle(canvas).fontFamily;
  switch (canvas.dataset.chart) {
    case 'surface':
      paintSurface(context, width, height);
      break;
    case 'reference-signal':
      paintPlot(context, width, height, font, referenceSignalAxis, [
        { samples: referenceSamples, color: '#5039bf', width: 1.7, step: true }
      ]);
      break;
    case 'reference-result':
      paintPlot(context, width, height, font, referenceResultAxis, [
        { samples: referencePoints.map(({ reference, deviation }) => [reference, deviation]), color: '#007795', points: true }
      ]);
      break;
    default:
      paintPlot(context, width, height, font, positionAxis, positionSeries, canvas.dataset.chart === 'compact-position');
  }
}

function paintPlot(context, width, height, font, axis, series, compact = false) {
  const left = compact ? 7 : 43;
  const right = width - (compact ? 7 : 13);
  const top = 7;
  const bottom = height - (compact ? 7 : 24);
  if (right <= left || bottom <= top) return;
  const x = value => left + (value - axis.x[0]) / (axis.x[1] - axis.x[0]) * (right - left);
  const y = value => bottom - (value - axis.y[0]) / (axis.y[1] - axis.y[0]) * (bottom - top);
  if (!compact && axis.windows) {
    context.fillStyle = '#efebfb';
    for (const [start, end] of axis.windows) context.fillRect(x(start), top, x(end) - x(start), bottom - top);
  }
  context.strokeStyle = '#dfdceb';
  context.lineWidth = 1;
  context.beginPath();
  for (const tick of axis.xTicks) {
    context.moveTo(x(tick), top);
    context.lineTo(x(tick), bottom);
  }
  for (const tick of axis.yTicks) {
    context.moveTo(left, y(tick));
    context.lineTo(right, y(tick));
  }
  context.stroke();
  if (!compact) {
    context.font = `500 12px ${font}`;
    context.fillStyle = '#4c435e';
    context.textAlign = 'right';
    context.textBaseline = 'middle';
    for (const tick of axis.yTicks) context.fillText(axisNumber.format(tick), left - 6, y(tick));
    context.textAlign = 'center';
    for (const tick of axis.xTicks) context.fillText(axisNumber.format(tick), x(tick), bottom + 12);
  }
  for (const line of series) {
    context.beginPath();
    context.strokeStyle = line.color;
    context.fillStyle = line.color;
    if (line.points) {
      for (const [time, value] of line.samples) {
        context.moveTo(x(time) + 4, y(value));
        context.arc(x(time), y(value), 4, 0, Math.PI * 2);
      }
      context.fill();
      continue;
    }
    context.setLineDash(line.dash || []);
    context.lineWidth = line.width;
    for (const [index, [time, value]] of line.samples.entries()) {
      if (line.step && index > 0) context.lineTo(x(time), y(line.samples[index - 1][1]));
      context.lineTo(x(time), y(value));
    }
    context.stroke();
  }
  context.setLineDash([]);
}

function paintSurface(context, width, height) {
  const steps = 18;
  const profile = .48;
  const point = (x, y) => {
    const peak = .32 * Math.exp(-((x - .52) ** 2 + (y - .53) ** 2) * 13);
    const z = .10 * Math.sin(14 * x + 7 * y) + .06 * Math.sin(16 * y) + peak;
    return [width * (.39 + .54 * x - .31 * y), height * (.40 + .26 * (x + y) - .73 * z), z];
  };
  for (let y = 0; y < steps; y++) {
    for (let x = 0; x < steps; x++) {
      const vertices = [
        point(x / steps, y / steps),
        point((x + 1) / steps, y / steps),
        point((x + 1) / steps, (y + 1) / steps),
        point(x / steps, (y + 1) / steps)
      ];
      context.beginPath();
      for (const [px, py] of vertices) context.lineTo(px, py);
      context.closePath();
      const elevation = vertices[0][2];
      context.fillStyle = `hsl(256 68% ${78 - 47 * elevation}%)`;
      context.fill();
      context.strokeStyle = 'rgb(81 51 190 / 35%)';
      context.lineWidth = Math.max(.45, width / 650);
      context.stroke();
    }
  }
  context.beginPath();
  for (let x = 0; x <= 64; x++) {
    const [px, py] = point(x / 64, profile);
    context.lineTo(px, py);
  }
  context.strokeStyle = '#006f91';
  context.lineWidth = Math.max(1.05, width / 160);
  context.stroke();
}

const measurementCharts = new ResizeObserver(entries => {
  for (const { target } of entries) paintMeasurement(target);
});
const measurementCanvases = [...document.querySelectorAll('canvas[data-chart]')];
for (const chart of measurementCanvases) {
  measurementCharts.observe(chart);
}
document.fonts.ready.then(() => measurementCanvases.forEach(paintMeasurement));

const displacement = averageInWindow(positionSamples, 8, 10) - averageInWindow(positionSamples, 0, 2);
for (const reading of document.querySelectorAll('[data-displacement]')) {
  reading.textContent = `${tableNumber.format(displacement)} мкм`;
}

const referenceChart = document.querySelector('.chart[data-chart]');
if (referenceChart) {
  const buttons = [...document.querySelectorAll('.scope-view [data-mode]')];
  const seriesLabel = document.getElementById('chart-series');
  const axisLabel = document.getElementById('chart-axis');
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const showsSignal = button.dataset.mode === 'signal';
      for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
      referenceChart.dataset.chart = showsSignal ? 'reference-signal' : 'reference-result';
      seriesLabel.textContent = showsSignal ? 'Положение, мкм' : 'Отклонение, мкм';
      axisLabel.textContent = showsSignal ? 'Время, с' : 'Опорное перемещение, мкм';
      referenceChart.setAttribute('aria-label', showsSignal
        ? 'Модельные отсчёты положения на пяти ступенях от нуля до четырёх микрометров'
        : 'Разности между средним и опорным значениями в пяти точках сравнения');
      paintMeasurement(referenceChart);
    });
  }
  const details = document.querySelector('.reference-data');
  for (const { reference, average, deviation } of referencePoints) {
    const row = details.querySelector('tbody').insertRow();
    for (const value of [reference, average, deviation]) row.insertCell().textContent = tableNumber.format(value);
  }
  details.hidden = false;
}
