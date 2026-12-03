const sampleNumber = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 3, maximumFractionDigits: 3});
function formatSample(value) {
  return sampleNumber.format(Math.abs(value) < .0005 ? 0 : value);
}

function updateStudy(slider) {
  const study = slider.closest('[data-study]');
  const index = Number(slider.value);
  const [time, raw] = positionSamples[index];
  const sec = tableNumber.format(time) + ' с';
  study.querySelector('[data-time]').textContent = sec;
  slider.setAttribute('aria-valuetext', sec);
  const readings = study.querySelector('[data-values]');
  if (study.dataset.study === 'versions') {
    const row = versionReadings[index];
    readings.textContent = 'Прежняя версия ' + tableNumber.format(row.old) +
      ' мкм · Новая ' + tableNumber.format(row.current) + ' мкм · Разность ' +
      (row.difference > 0 ? '+' : '') + row.difference + ' нм';
  } else {
    readings.textContent = 'Исходный отсчёт ' + formatSample(raw) +
      ' мкм · Сглаженное значение ' + formatSample(filteredPosition[index][1]) + ' мкм';
  }
  for (const canvas of study.querySelectorAll('canvas[data-chart]')) paintMeasurement(canvas);
}

for (const reader of document.querySelectorAll('[data-study] .study-reader')) {
  reader.hidden = false;
  updateStudy(reader.querySelector('input'));
}
// Enlarged screens use the same controls on a fresh copy of the figure.
document.addEventListener('input', event => {
  if (event.target.matches('.study-reader input[type="range"]')) updateStudy(event.target);
});
