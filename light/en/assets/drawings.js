const drawingColors = {
  outline: '#b5c3e4',
  detail: '#707fa8',
  axis: '#7269be',
  dimension: '#4ec8fa',
  text: '#e5ebff'
};

const lightDrawingColors = {
  outline: '#313954',
  detail: '#69708a',
  axis: '#8577bd',
  dimension: '#5039bf',
  text: '#252d45'
};

function drawingTools(context) {
  const { outline, detail, axis, dimension, text } = context.canvas.dataset.palette === 'light' ? lightDrawingColors : drawingColors;
  const path = (points, color = outline, dash = []) => {
    context.save();
    context.strokeStyle = color;
    context.setLineDash(dash);
    context.beginPath();
    for (const [x, y] of points) context.lineTo(x, y);
    context.stroke();
    context.restore();
  };
  const rectangle = (x, y, width, height, color = outline) => {
    context.strokeStyle = color;
    context.strokeRect(x, y, width, height);
  };
  const circle = (x, y, radius, color = outline) => {
    context.strokeStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.stroke();
  };
  const label = (value, x, y, color = text) => {
    context.fillStyle = color;
    context.textAlign = 'center';
    context.font = '600 14px Consolas, monospace';
    context.fillText(value, x, y);
  };
  const measure = (x, y, endX, endY, symbol, labelX, labelY) => {
    const length = Math.hypot(endX - x, endY - y);
    const u = (endX - x) / length;
    const v = (endY - y) / length;
    path([[x, y], [endX, endY]], dimension);
    for (const [tx, ty, direction] of [[x, y, 1], [endX, endY, -1]]) {
      path([
        [tx + direction * u * 7 - v * 3, ty + direction * v * 7 + u * 3],
        [tx, ty],
        [tx + direction * u * 7 + v * 3, ty + direction * v * 7 - u * 3]
      ], dimension);
    }
    label(symbol, labelX, labelY, dimension);
  };
  return { path, rectangle, circle, label, measure, detail, axis, dimension };
}

function frontView(context) {
  const { path, rectangle, circle, label, measure, detail, axis, dimension } = drawingTools(context);

  rectangle(78, 64, 420, 22);
  rectangle(78, 86, 20, 138);
  rectangle(478, 86, 20, 138);
  rectangle(78, 224, 420, 26);
  path([[103, 226], [103, 244], [472, 244], [472, 226]], detail);
  path([[91, 73], [487, 73]], detail);
  path([[117, 216], [466, 216]], detail);
  path([[111, 209], [462, 209]], detail);

  for (const x of [119, 436]) {
    rectangle(x, 250, 22, 10, detail);
    rectangle(x - 5, 260, 32, 7);
  }
  for (const x of [88, 488]) {
    for (const y of [75, 96, 211, 235]) circle(x, y, 3.2, detail);
  }

  rectangle(125, 125, 84, 55);
  rectangle(209, 137, 27, 31);
  rectangle(235, 144, 9, 17, detail);
  rectangle(147, 180, 39, 12, detail);
  rectangle(126, 192, 84, 16);
  rectangle(135, 205, 70, 18, detail);
  for (let x = 132; x < 166; x += 6) path([[x, 130], [x, 173]], detail);

  rectangle(357, 118, 88, 67);
  rectangle(332, 132, 25, 40);
  rectangle(325, 135, 7, 34, detail);
  rectangle(377, 185, 48, 9, detail);
  rectangle(352, 194, 88, 16);
  rectangle(359, 207, 75, 16, detail);
  for (const x of [367, 436]) {
    circle(x, 128, 2.8, detail);
    circle(x, 175, 2.8, detail);
  }

  rectangle(282, 123, 14, 58);
  rectangle(276, 136, 6, 32, detail);
  rectangle(278, 181, 24, 12, detail);
  rectangle(262, 193, 57, 14);
  rectangle(268, 205, 47, 19, detail);
  path([[103, 152], [475, 152]], axis, [6, 5]);
  path([[287, 115], [287, 72], [331, 42]], detail);
  label('Optical channel', 384, 40);

  path([[78, 250], [78, 301]], dimension);
  path([[498, 250], [498, 301]], dimension);
  measure(78, 291, 498, 291, 'L', 288, 283);
  path([[35, 64], [73, 64]], dimension);
  path([[35, 267], [112, 267]], dimension);
  measure(43, 64, 43, 267, 'H', 28, 170);
}

function topView(context) {
  const { path, rectangle, circle, measure, detail, axis, dimension } = drawingTools(context);

  rectangle(64, 37, 318, 131);
  rectangle(75, 46, 296, 113, detail);
  rectangle(83, 55, 280, 100, detail);
  for (const x of [77, 369]) {
    for (const y of [49, 157]) circle(x, y, 3.6);
  }
  for (const y of [70, 140]) {
    path([[87, y], [357, y]], detail);
    path([[87, y + 4], [357, y + 4]], detail);
  }

  rectangle(101, 82, 63, 49);
  rectangle(164, 92, 20, 29);
  rectangle(280, 79, 63, 55);
  rectangle(261, 89, 19, 34);
  rectangle(212, 87, 13, 39);
  rectangle(206, 80, 27, 52, detail);
  path([[78, 106], [366, 106]], axis, [5, 5]);
  path([[218, 48], [218, 160]], axis, [5, 5]);
  path([[36, 37], [61, 37]], dimension);
  path([[36, 168], [61, 168]], dimension);
  measure(40, 37, 40, 168, 'B', 25, 104);
}

function flangeView(context) {
  const { path, rectangle, circle, measure, detail, axis, dimension } = drawingTools(context);
  const centerX = 129;
  const centerY = 103;
  circle(centerX, centerY, 62);
  circle(centerX, centerY, 54, detail);
  circle(centerX, centerY, 37);
  circle(centerX, centerY, 30, detail);
  for (let i = 0; i < 8; i++) {
    const angle = Math.PI * i / 4;
    circle(centerX + 46 * Math.cos(angle), centerY + 46 * Math.sin(angle), 4.2);
  }
  path([[57, centerY], [202, centerY]], axis, [5, 5]);
  path([[centerX, 32], [centerX, 173]], axis, [5, 5]);
  path([[67, 143], [67, 192]], dimension);
  path([[191, 143], [191, 192]], dimension);
  measure(67, 185, 191, 185, 'D', centerX, 177);

  path([[263, 41], [286, 41], [286, 53], [317, 53], [317, 68], [343, 68], [343, 138],
    [317, 138], [317, 153], [286, 153], [286, 165], [263, 165], [263, 41]]);
  path([[280, 45], [280, 163]], detail);
  path([[294, 62], [294, 145]], detail);
  path([[306, 62], [306, 145]], detail);
  path([[252, 103], [353, 103]], axis, [5, 5]);
  path([[268, 49], [296, 49]], detail, [3, 3]);
  path([[268, 157], [296, 157]], detail, [3, 3]);
}

// Functional layouts use logical ports and named records rather than physical dimensions.
function exchangeDiagram(context, kind) {
  const ink = '#232136', violet = '#6543b4', teal = '#007b90';
  const box = (x, y, width, title, note) => {
    context.fillStyle = '#fff';
    context.strokeStyle = '#9b90b5';
    context.lineWidth = 1.4;
    context.beginPath();
    context.roundRect(x, y, width, 54, 6);
    context.fill();
    context.stroke();
    context.textAlign = 'center';
    context.fillStyle = ink;
    context.font = '650 16px "HarmonyOS Sans", sans-serif';
    context.fillText(title, x + width / 2, y + 22);
    context.fillStyle = '#5c566b';
    context.font = '13px "HarmonyOS Sans", sans-serif';
    context.fillText(note, x + width / 2, y + 41);
  };
  const route = (points, color = violet) => {
    context.strokeStyle = color;
    context.fillStyle = color;
    context.lineWidth = 2;
    context.beginPath();
    for (const [x, y] of points) context.lineTo(x, y);
    context.stroke();
    const [x, y] = points.at(-1), [previousX, previousY] = points.at(-2);
    const angle = Math.atan2(y - previousY, x - previousX);
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(-7, -4);
    context.lineTo(-7, 4);
    context.fill();
    context.restore();
  };
  if (kind === 'channels') {
    box(12, 12, 146, 'Thermometer', 'temperature, °C');
    box(12, 81, 146, 'Flow meter', 'flow rate, m³/h');
    box(12, 150, 146, 'Voltmeter', 'voltage, V');
    box(230, 81, 166, 'Program', 'time · channel · unit');
    route([[158,39],[195,39],[195,96],[230,96]]);
    route([[158,108],[230,108]]);
    route([[158,177],[195,177],[195,120],[230,120]]);
  } else if (kind === 'control') {
    box(12, 81, 145, 'Program', 'measurement cycle');
    box(251, 81, 145, 'Controller', 'stand condition');
    route([[84,81],[84,49],[323,49],[323,80]]);
    route([[323,135],[323,167],[84,167],[84,136]], teal);
    context.font = '600 15px "HarmonyOS Sans", sans-serif';
    context.fillStyle = violet;
    context.fillText('Start command', 203, 38);
    context.fillStyle = teal;
    context.fillText('Answer and status', 203, 193);
  } else {
    box(12, 12, 154, 'Counts', 'time and units');
    box(12, 94, 154, 'Options', 'mode and technique');
    box(235, 53, 160, 'Session archive', 'original entry');
    box(235, 150, 160, 'Protocol', 'calculation and result');
    route([[166,39],[197,39],[197,70],[235,70]]);
    route([[166,121],[197,121],[197,91],[235,91]]);
    route([[315,107],[315,150]],teal);
  }
}

const views = {
  channels: { width: 408, height: 216, draw: context => exchangeDiagram(context, 'channels') },
  control: { width: 408, height: 216, draw: context => exchangeDiagram(context, 'control') },
  session: { width: 408, height: 216, draw: context => exchangeDiagram(context, 'session') },
  front: { width: 560, height: 330, draw: frontView },
  top: { width: 420, height: 210, draw: topView },
  detail: { width: 420, height: 210, draw: flangeView }
};

function paintDrawing(canvas) {
  const view = views[canvas.dataset.view];
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d');
  context.setTransform(canvas.width / view.width, 0, 0, canvas.height / view.height, 0, 0);
  context.lineWidth = 1.15;
  view.draw(context);
}

const drawings = [...document.querySelectorAll('.drawing[data-view]')];
const drawingObserver = new ResizeObserver(entries => {
  for (const entry of entries) paintDrawing(entry.target);
});
for (const drawing of drawings) {
  paintDrawing(drawing);
  drawingObserver.observe(drawing);
}
