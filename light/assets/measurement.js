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

// Both display formats read the same archived sample. Compare integer hundredths
// of a micrometre so that their difference in nanometres is exact.
const versionReadings = positionSamples.map(([time, value]) => {
  const archived = Number(value.toFixed(8));
  const oldHundredths = Math.round(archived * 10) * 10;
  const newHundredths = Math.round(archived * 100);
  return {time, old: oldHundredths / 100, current: newHundredths / 100,
    difference: (newHundredths - oldHundredths) * 10};
});
const versionCurves = [
  { samples: versionReadings.map(r => [r.time, r.old]), color: '#5133be', width: 2, dash: [5, 3] },
  { samples: versionReadings.map(r => [r.time, r.current]), color: '#007795', width: 1.6 }
];
const versionDifference = [{samples: versionReadings.map(r => [r.time, r.difference]), color: '#5133be', width: 1.3}];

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
const profileSamples = Array.from({ length: 201 }, (_, index) => {
  const position = index / 100;
  const envelope = .28 + .2 * Math.exp(-((position - .91) ** 2) / .04);
  const signal = envelope * Math.sin(position * 12.6 - .7) + .21 * Math.sin(position * 65) + .1 * Math.sin(position * 114);
  return [position, signal];
});
const profileAxis = {
  x: [0, 2.2], y: [-1.12, 1.12], xTicks: [0, .5, 1, 1.5, 2], yTicks: [-1, 0, 1],
  xLabel: 'x, мм'
};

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
  const cursor = canvas.closest('[data-study]')?.querySelector('input[type="range"]');
  const selected = cursor ? Number(cursor.value) : null;
  switch (canvas.dataset.chart) {
    case 'surface':
      paintSurface(context, width, height);
      break;
    case 'reference-surface':
      paintReferenceSurface(context, width, height, font);
      break;
    case 'profile-signal':
      paintPlot(context, width, height, font, profileAxis, [
        { samples: profileSamples, color: '#7650cb', width: 1.05 }
      ]);
      break;
    case 'profile-signal-dark':
      paintPlot(context, width, height, font, {
        ...profileAxis, gridColor: '#ffffff35', labelColor: '#f4efff'
      }, [{ samples: profileSamples, color: '#57dcf2', width: 1.25 }]);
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
    case 'version-pair':
      paintPlot(context, width, height, font, {...positionAxis, windows: []}, versionCurves, false, selected);
      break;
    case 'version-difference':
      paintPlot(context, width, height, font, {
        x: [0, 10], y: [-60, 60], xTicks: positionAxis.xTicks, yTicks: [-50, 0, 50]
      }, versionDifference, false, selected);
      break;
    default:
      paintPlot(context, width, height, font, positionAxis, positionSeries, canvas.dataset.chart === 'compact-position', selected);
  }
}

function paintPlot(context, width, height, font, axis, series, compact = false, selected = null) {
  const left = compact ? 7 : axis.xLabel ? 32 : 43;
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
  context.strokeStyle = axis.gridColor || '#dfdceb';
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
    context.font = `500 ${axis.xLabel ? 9 : 12}px ${font}`;
    context.fillStyle = axis.labelColor || '#4c435e';
    context.textAlign = 'right';
    context.textBaseline = 'middle';
    for (const tick of axis.yTicks) context.fillText(axisNumber.format(tick), left - 6, y(tick));
    context.textAlign = 'center';
    for (const tick of axis.xTicks) context.fillText(axisNumber.format(tick), x(tick), bottom + 12);
    if (axis.xLabel) {
      context.textAlign = 'right';
      context.fillText(axis.xLabel, right, bottom + 22);
    }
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
  if (selected !== null) {
    const px = x(series[0].samples[selected][0]);
    context.strokeStyle = '#514b65';
    context.lineWidth = 1;
    context.setLineDash([2, 4]);
    context.beginPath();
    context.moveTo(px, top);
    context.lineTo(px, bottom);
    context.stroke();
    context.setLineDash([]);
    for (const line of series) {
      context.beginPath();
      context.arc(px, y(line.samples[selected][1]), 3.4, 0, 2 * Math.PI);
      context.fillStyle = line.color;
      context.fill();
      context.strokeStyle = '#ffffff';
      context.stroke();
    }
  }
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

function paintReferenceSurface(context, width, height, font) {
  const steps = 30;
  const project = (x, y, z) => [width * (.41 + .55 * x - .26 * y), height * (.45 + .30 * y - .11 * x - .36 * z)];
  const heightAt = (x, y) => {
    const peaks = .86 * Math.exp(-((x - .63) ** 2 + (y - .43) ** 2) * 17);
    return peaks + .31 * Math.sin(12 * x + 7 * y) + .18 * Math.sin(9 * y - 4 * x);
  };
  const drawPath = (points, close = false) => {
    context.beginPath();
    for (const point of points) context.lineTo(...point);
    if (close) context.closePath();
  };
  context.lineWidth = .65;
  for (let i = 0; i <= 5; i++) {
    const t = i / 5;
    context.strokeStyle = '#afa2d333';
    drawPath([project(t, 1, -.76), project(t, 0, -.76), project(t, 0, 1.2)]);
    context.stroke();
    drawPath([project(1, t, -.76), project(0, t, -.76), project(0, t, 1.2)]);
    context.stroke();
    drawPath([project(0, 1, t * 1.96 - .76), project(0, 0, t * 1.96 - .76), project(1, 0, t * 1.96 - .76)]);
    context.stroke();
  }
  for (let row = 0; row < steps; row++) {
    for (let column = steps - 1; column >= 0; column--) {
      const x = column / steps;
      const y = row / steps;
      const z = heightAt(x, y);
      const step = 1 / steps;
      drawPath([[x, y], [x + step, y], [x + step, y + step], [x, y + step]]
        .map(([u, v]) => project(u, v, heightAt(u, v))), true);
      context.fillStyle = `hsl(256 77% ${79 - 23 * z}%)`;
      context.fill();
      context.strokeStyle = 'rgb(112 75 188 / 33%)';
      context.lineWidth = .48;
      context.stroke();
    }
  }
  const crossSection = .62;
  drawPath(Array.from({ length: 81 }, (_, index) => {
    const x = index / 80;
    return project(x, crossSection, heightAt(x, crossSection));
  }));
  context.strokeStyle = '#13c5e1';
  context.lineWidth = Math.max(1.05, width / 190);
  context.stroke();
  context.font = `600 8px ${font}`;
  context.fillStyle = '#4c435e';
  const labels = [
    [0, 1, -.76, '0', -6, 9], [.5, 1, -.76, '1', 0, 9], [1, 1, -.76, '2', 4, 9],
    [1, .52, -.76, '1', 5, 0], [1, 0, -.76, '0', 5, 0],
    [0, 1, .93, 'z, мкм', -29, -7], [0, 1, .7, '4', -12, 0],
    [0, 1, 0, '0', -12, 0], [0, 1, -.76, '−4', -15, 0],
    [.62, 1, -.76, 'x, мм', 1, 17], [1, .42, -.76, 'y, мм', 9, 15]
  ];
  for (const [x, y, z, label, dx, dy] of labels) {
    const [px, py] = project(x, y, z);
    context.fillText(label, px + dx, py + dy);
  }
}

const measurementCharts = new ResizeObserver(entries => {
  for (const { target } of entries) paintMeasurement(target);
});
const measurementCanvases = [...document.querySelectorAll('canvas[data-chart]')];
for (const chart of measurementCanvases) {
  measurementCharts.observe(chart);
}
document.fonts.ready.then(() => measurementCanvases.forEach(paintMeasurement));

const referenceStage = document.querySelector('.reference-stage');
if (referenceStage) {
  const scaleReference = () => {
    const width = referenceStage.clientWidth;
    if (!width) return;
    const scale = width / 1280;
    document.body.style.setProperty('--reference-unit', `${scale}px`);
    referenceStage.style.setProperty('--reference-scale', scale);
    for (const canvas of referenceStage.querySelectorAll('canvas')) paintMeasurement(canvas);
  };
  new ResizeObserver(scaleReference).observe(referenceStage);
  scaleReference();
}

const displacement = averageInWindow(positionSamples, 8, 10) - averageInWindow(positionSamples, 0, 2);
const displacementValue = tableNumber.format(displacement);
for (const reading of document.querySelectorAll('[data-displacement]')) {
  reading.textContent = `${displacementValue} мкм`;
}
for (const reading of document.querySelectorAll('[data-displacement-value]')) {
  reading.textContent = displacementValue;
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
  for (const note of document.querySelectorAll('[data-reference-point]')) {
    const point = referencePoints[Number(note.dataset.referencePoint)];
    note.textContent = 'Среднее положение ' + tableNumber.format(point.average) +
      ' мкм. Отклонение от опорного значения ' + tableNumber.format(point.deviation) +
      ' мкм. Интервал усреднения от ' + axisNumber.format(2 * point.reference + .5) +
      ' до ' + axisNumber.format(2 * point.reference + 1.5) + ' с, правая граница исключена.';
  }
}
