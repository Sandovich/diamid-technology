(() => {
  "use strict";

  const purple = "#5535af";
  const teal = "#11738a";
  const average = values => values.reduce((sum, value) => sum + value, 0) / values.length;
  const format = (value, digits = 0) => value.toLocaleString("en-US", {
    minimumFractionDigits: digits, maximumFractionDigits: digits
  });
  const signed = (value, digits) => (value > 0 ? "+" : "") + format(value, digits);

  function chart(config) {
    const { xTicks, yTicks } = config;
    const scale = (value, ticks, start, end) =>
      start + (value - ticks[0]) / (ticks.at(-1) - ticks[0]) * (end - start);
    const x = value => scale(value, xTicks, 43, 320);
    const y = value => scale(value, yTicks, 128, 12);
    const line = (x1, y1, x2, y2, color, extra = "") =>
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" ${extra}/>`;
    const dot = (a, b, color, r = 3, fill = color) =>
      `<circle cx="${x(a)}" cy="${y(b)}" r="${r}" fill="${fill}" stroke="${color}" stroke-width="1.8"/>`;
    const path = (points, color, extra = "") =>
      `<polyline points="${points.map(([a, b]) => x(a) + "," + y(b)).join(" ")}" fill="none" stroke="${color}" stroke-width="2.1" ${extra}/>`;
    const grid = yTicks.map(t => line(37, y(t), 328, y(t), t === 0 ? "#a5a2b3" : "#e2dfe9")
      + `<text x="32" y="${y(t) + 4}" text-anchor="end">${format(t, config.yDigits || 0)}</text>`).join("");
    const labels = xTicks.map(t => `<text x="${x(t)}" y="150" text-anchor="middle">${format(t, Number.isInteger(t) ? 0 : 1)}</text>`).join("");
    const guide = a => line(x(a), 10, x(a), 128, "#9a90b9", 'stroke-dasharray="3 4"');
    return `<svg viewBox="0 0 344 157" aria-hidden="true">${grid}${labels}${config.draw({ x, y, line, dot, path, guide })}</svg>`;
  }

  const temperatures = [20, 40, 60, 80, 100, 120];
  const heating = [0, 4.6, 9.4, 14.4, 19.6, 25.0];
  const cooling = [0.2, 5.1, 10.1, 15.2, 20.1, 25.0];
  const mixtures = [0, 20, 40, 60, 80, 100];
  const gasReadings = [0.2, 19.7, 40.5, 59.6, 80.8, 99.5];
  const concentrations = [0, 5, 10, 15, 20];
  const absorbances = [0.010, 0.060, 0.108, 0.163, 0.209];
  const samples = [0.055, 0.135, 0.175, 0.250];
  const meanC = average(concentrations);
  const meanA = average(absorbances);
  const slope = concentrations.reduce((sum, c, i) => sum + (c - meanC) * (absorbances[i] - meanA), 0)
    / concentrations.reduce((sum, c) => sum + (c - meanC) ** 2, 0);
  const intercept = meanA - slope * meanC;
  const flows = [2, 5, 10, 15, 20];
  const referenceVolumes = [50, 100, 200, 300, 400];
  const collected = [[49.94, 49.96, 49.98], [99.96, 100.02, 100.04], [200.04, 200.08, 200.12],
    [300.12, 300.21, 300.27], [400.24, 400.36, 400.44]];
  const deviations = collected.map((runs, i) => runs.map(v => 100 * (v - referenceVolumes[i]) / referenceVolumes[i]));

  const studies = {
    dilatometer: {
      title: "Sample elongation", control: "End of heating interval", initial: 2,
      options: temperatures.slice(1).map(t => t + " °C"),
      yLabel: "Length change, µm", xLabel: "Sample temperature, °C",
      legend: "Solid line with dots - heating. Dashed line - cooling.",
      read(index) {
        const i = index + 1, t = temperatures[i], length = 20;
        const alpha = 1000 * heating[i] / (length * (t - temperatures[0]));
        return {
          plot: chart({ xTicks: temperatures, yTicks: [0, 10, 20, 30], draw: ({ path, dot, guide }) =>
            guide(t) + path(temperatures.map((v, j) => [v, heating[j]]), purple)
            + path(temperatures.map((v, j) => [v, cooling[j]]), teal, 'stroke-dasharray="5 4"')
            + temperatures.map((v, j) => dot(v, heating[j], purple, j === i ? 4.6 : 2.5, "white")).join("") }),
          metrics: [["Elongation at " + t + " °C", format(heating[i], 1) + " µm"], ["Average coefficient", format(alpha, 1) + " × 10⁻⁶ K⁻¹"]],
          note: `At 20 °C the sample length is 20 mm. For the interval 20–${t} °C divide the elongation by the original length and the change in temperature.`
        };
      }
    },
    "gas-analyser": {
      title: "Deviation of gas analyzer readings", control: "Mole fraction of CO in mixture", initial: 2,
      options: mixtures.map(v => v + " µmol/mol"),
      yLabel: "Deviation, µmol/mol", xLabel: "Reference mole fraction, µmol/mol",
      legend: "A column above zero means an overestimated reading, below zero means an underestimated reading.",
      read(i) {
        const delta = gasReadings[i] - mixtures[i];
        return {
          plot: chart({ xTicks: mixtures, yTicks: [-1, -0.5, 0, 0.5, 1], yDigits: 1, draw: ({ x, y }) =>
            mixtures.map((v, j) => {
              const height = y(gasReadings[j] - v);
              return `<rect x="${x(v) - 6}" y="${Math.min(y(0), height)}" width="12" height="${Math.abs(height - y(0))}" fill="${j === i ? purple : "#aba0cd"}" rx="1"/>`;
            }).join("") }),
          metrics: [["Average reading", format(gasReadings[i], 1) + " µmol/mol"], ["Deviation", signed(delta, 1) + " µmol/mol"]],
          note: i === 0 ? "For a zero gas, the model specifies a mole fraction of CO equal to zero. The average channel reading indicates its offset at that point."
            : "Subtract the reference CO mole fraction from the average steady-state reading. We save the deviation sign in the protocol."
        };
      }
    },
    spectrometer: {
      title: "Calibration and calculation of concentration", control: "Test sample", initial: 1,
      options: samples.map((_, i) => "Sample " + (i + 1)), yLabel: "Optical Density", xLabel: "Lead concentration in solution, µg/l",
      legend: "Circles are calibration solutions. Line - linear regression. Diamond - selected sample in the range.",
      read(i) {
        const a = samples[i], c = (a - intercept) / slope;
        const valid = a >= absorbances[0] && a <= absorbances.at(-1) && c >= 0 && c <= concentrations.at(-1);
        return {
          plot: chart({ xTicks: concentrations, yTicks: [0, 0.05, 0.10, 0.15, 0.20, 0.25], yDigits: 2, draw: ({ x, y, dot, path }) => {
            const upper = concentrations.at(-1);
            let marks = path([[0, intercept], [upper, intercept + upper * slope]], purple)
              + concentrations.map((v, j) => dot(v, absorbances[j], purple, 3.5, "white")).join("");
            if (valid) marks += `<path d="M ${x(c)} ${y(a)-6} l 6 6 -6 6 -6 -6 z" fill="${teal}" stroke="white"/>`;
            return marks;
          } }),
          metrics: [["Optical Density", format(a, 3)], ["In the original sample", valid ? format(c * 2, 1) + " µg/l" : "Out of range"]],
          note: valid ? "We find the concentration of the solution using the calibration line. For the initial sample, we take into account a twofold dilution."
            : "The optical density exceeds the upper calibration point. Additional dilution and repeat measurement are required to determine the concentration."
        };
      }
    },
    "flow-bench": {
      title: "Comparison across three test runs", control: "Fluid flow", initial: 2,
      options: flows.map(v => v + " m³/h"), yLabel: "Relative deviation, %", xLabel: "Volumetric flow rate, m³/h",
      legend: "The dot is the average of the three test runs. The vertical segment connects the smallest and largest deviations.",
      read(i) {
        const row = deviations[i], span = Math.max(...row) - Math.min(...row);
        return {
          plot: chart({ xTicks: flows, yTicks: [-0.15, -0.10, -0.05, 0, 0.05, 0.10, 0.15], yDigits: 2, draw: ({ x, y, line, dot }) =>
            flows.map((q, j) => {
              const group = deviations[j], lo = y(Math.min(...group)), hi = y(Math.max(...group)), cx = x(q);
              return line(cx, lo, cx, hi, teal) + line(cx-4, lo, cx+4, lo, teal) + line(cx-4, hi, cx+4, hi, teal)
                + dot(q, average(group), purple, j === i ? 5 : 3.4, j === i ? purple : "white");
            }).join("") }),
          metrics: [["Average deviation", signed(average(row), 3) + " %"], ["Range of deviations", format(span, 3) + " p.p."]],
          note: `The reference volume of each test run is ${referenceVolumes[i]} l. Flow meter readings - ${collected[i].map(v => format(v, 2)).join(" / ")} l. Relative deviation is the volume difference divided by the reference volume.`
        };
      }
    }
  };

  for (const host of document.querySelectorAll(".lab-dashboard")) {
    const study = studies[host.dataset.lab];
    if (!study) continue;
    host.innerHTML = `<header class="lab-panel-head"><h3>${study.title}</h3><span>Model data</span></header>
      <label class="lab-selector">${study.control}<select>${study.options.map((s, i) => `<option value="${i}">${s}</option>`).join("")}</select></label>
      <div class="lab-plot"><span>${study.yLabel}</span><div class="lab-plot-area"></div><span class="lab-axis-x">${study.xLabel}</span></div>
      <p class="lab-key">${study.legend}</p><div class="lab-readout" aria-live="polite" aria-atomic="true"></div>`;
    const select = host.querySelector("select");
    const update = () => {
      const { plot, metrics, note } = study.read(select.selectedIndex);
      host.querySelector(".lab-plot-area").innerHTML = plot;
      host.querySelector(".lab-readout").innerHTML = `<dl>${metrics.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl><p>${note}</p>`;
    };
    select.selectedIndex = study.initial;
    select.addEventListener("change", update);
    update();
    host.hidden = false;
  }
})();
