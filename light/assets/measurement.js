function paintMeasurement(canvas) {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d');
  if (!context) return;
  context.scale(ratio, ratio);
  if (canvas.dataset.chart === 'surface') {
    paintSurface(context, width, height);
  } else {
    paintTrace(context, width, height);
  }
}

function paintTrace(context, width, height) {
  const margin = 8;
  const graphWidth = width - margin * 2;
  const graphHeight = height - margin * 2;
  if (graphWidth <= 0 || graphHeight <= 0) return;
  context.strokeStyle = '#e2ddef';
  context.lineWidth = 1;
  context.beginPath();
  for (let i = 0; i <= 8; i++) {
    const x = margin + graphWidth * i / 8;
    context.moveTo(x, margin);
    context.lineTo(x, height - margin);
  }
  for (let i = 0; i <= 4; i++) {
    const y = margin + graphHeight * i / 4;
    context.moveTo(margin, y);
    context.lineTo(width - margin, y);
  }
  context.stroke();
  context.beginPath();
  for (let i = 0; i <= 128; i++) {
    const t = i / 128;
    const wave = .42 * Math.sin(t * 37) + .18 * Math.sin(t * 164) + .24 * Math.sin(t * 12);
    context.lineTo(margin + t * graphWidth, height / 2 - wave * graphHeight * .52);
  }
  context.strokeStyle = '#5133be';
  context.lineWidth = 1.8;
  context.stroke();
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
for (const chart of document.querySelectorAll('.demo-chart')) {
  measurementCharts.observe(chart);
}
