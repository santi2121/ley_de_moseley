'use strict';

// ===== TABS =====
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(s => s.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + tab).classList.add('active');
    if (tab === 'graph') buildGraph();
  });
});

// ===== ELEMENT SELECT & SLIDER SYNC =====
const elementSelect = document.getElementById('elementSelect');
const zSlider = document.getElementById('zSlider');
const zBadge = document.getElementById('zBadge');
const elementPreview = document.getElementById('elementPreview');

const elementData = {};
document.querySelectorAll('#elementSelect option').forEach(opt => {
  elementData[opt.value] = parseInt(opt.dataset.z);
});

function elementNameFromSym(sym) {
  const opt = document.querySelector(`#elementSelect option[value="${sym}"]`);
  if (!opt) return sym;
  const parts = opt.textContent.split('—');
  return parts[1] ? parts[1].split('(')[0].trim() : sym;
}

function updatePreview(sym, Z) {
  const nameDiv = elementPreview.querySelector('.atom-name');
  const zDiv    = elementPreview.querySelector('.atom-z');
  const symDiv  = elementPreview.querySelector('.atom-symbol');
  symDiv.textContent = sym;
  nameDiv.textContent = elementNameFromSym(sym);
  zDiv.textContent = `Número atómico: ${Z}`;
  zBadge.textContent = `Z = ${Z}`;
  // update slider gradient
  const pct = ((Z - 20) / (50 - 20)) * 100;
  zSlider.style.background = `linear-gradient(to right, #2563EB 0%, #2563EB ${pct}%, #E5E7EB ${pct}%)`;
}

elementSelect.addEventListener('change', () => {
  const sym = elementSelect.value;
  const Z   = elementData[sym] || 26;
  zSlider.value = Z;
  updatePreview(sym, Z);
});

zSlider.addEventListener('input', () => {
  const Z = parseInt(zSlider.value);
  // find closest element
  let closest = null, diff = Infinity;
  for (const [sym, z] of Object.entries(elementData)) {
    if (Math.abs(z - Z) < diff) { diff = Math.abs(z - Z); closest = sym; }
  }
  if (closest) {
    elementSelect.value = closest;
    updatePreview(closest, Z);
  }
});

// init preview
updatePreview('Fe', 26);

// ===== SERIES BUTTONS =====
let currentSeries = 'K';
document.querySelectorAll('.series-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.series-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentSeries = btn.dataset.series;
  });
});

// ===== CALCULATE =====
document.getElementById('calcBtn').addEventListener('click', calculate);

async function calculate() {
  const sym    = elementSelect.value;
  const Z      = parseInt(zSlider.value);
  const series = currentSeries;

  const btn = document.getElementById('calcBtn');
  btn.innerHTML = '<span class="spinner"></span><span>Calculando...</span>';
  btn.disabled = true;

  try {
    const res  = await fetch('/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ element: sym, Z, series })
    });
    const data = await res.json();
    displayResults(data);
    displaySteps(data.steps);
  } catch (e) {
    alert('Error al conectar con el servidor. Asegúrate de que Flask está corriendo.');
  } finally {
    btn.innerHTML = '<span>Calcular rayos X</span><span class="btn-icon">→</span>';
    btn.disabled = false;
  }
}

function fmtNum(n, decimals = 4) {
  if (Math.abs(n) >= 1e12 || (Math.abs(n) < 0.001 && n !== 0)) {
    return n.toExponential(3);
  }
  return parseFloat(n.toFixed(decimals)).toLocaleString('es-ES', { maximumFractionDigits: decimals });
}

function displayResults(data) {
  document.getElementById('resultPlaceholder').style.display = 'none';
  document.getElementById('resultContent').style.display = 'block';

  const grid = document.getElementById('metricsGrid');
  grid.innerHTML = `
    <div class="metric-card highlight">
      <div class="metric-label">Frecuencia f</div>
      <div class="metric-value">${fmtNum(data.frequency, 3)}</div>
      <div class="metric-unit">Hz</div>
    </div>
    <div class="metric-card highlight">
      <div class="metric-label">√f (Moseley)</div>
      <div class="metric-value">${fmtNum(data.sqrt_frequency, 3)}</div>
      <div class="metric-unit">Hz½</div>
    </div>
    <div class="metric-card">
      <div class="metric-label">Longitud de onda λ</div>
      <div class="metric-value">${fmtNum(data.wavelength_pm, 4)}</div>
      <div class="metric-unit">picómetros (pm)</div>
    </div>
    <div class="metric-card">
      <div class="metric-label">Energía del fotón</div>
      <div class="metric-value">${fmtNum(data.energy_keV, 4)}</div>
      <div class="metric-unit">keV</div>
    </div>
  `;

  const ml = document.getElementById('moseleyLine');
  ml.innerHTML = `
    <strong>Interpretación (${data.series_label}):</strong> El elemento <strong>${data.element}</strong> 
    con Z = ${data.Z} emite rayos X de serie ${data.series_label} con una frecuencia de 
    <em>${fmtNum(data.frequency, 3)} Hz</em>, equivalente a una energía de 
    <em>${fmtNum(data.energy_keV, 3)} keV</em> y longitud de onda 
    <em>${fmtNum(data.wavelength_pm, 2)} pm</em>. La gráfica de Moseley ubica este elemento 
    en √f = ${fmtNum(data.sqrt_frequency, 3)} Hz½.
  `;
}

function displaySteps(steps) {
  const card = document.getElementById('stepsCard');
  card.style.display = 'block';
  const container = document.getElementById('stepsContainer');
  container.innerHTML = '';
  steps.forEach((s, i) => {
    const div = document.createElement('div');
    div.className = 'step-item';
    div.style.animationDelay = `${i * 0.06}s`;
    div.innerHTML = `
      <div class="step-number">${s.step}</div>
      <div class="step-body">
        <div class="step-title">${s.title}</div>
        <div class="step-formula">${s.formula}</div>
        <div class="step-explanation">${s.explanation}</div>
        ${s.result ? `<div class="step-result">✓ ${s.result}</div>` : ''}
      </div>
    `;
    container.appendChild(div);
  });
  card.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ===== GRAPH =====
let moseleyChartInstance = null;

async function buildGraph() {
  const series  = document.getElementById('graphSeries').value;
  const yAxis   = document.getElementById('graphYAxis').value;

  const res  = await fetch('/calculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ element: 'Ca', Z: 20, series })
  });
  const data = await res.json();
  const elements = data.all_elements.sort((a, b) => a.Z - b.Z);

  const labels   = elements.map(e => e.symbol);
  const Zs       = elements.map(e => e.Z);
  const yValues  = elements.map(e => {
    if (yAxis === 'sqrt_freq')    return parseFloat(e.sqrt_freq.toFixed(4));
    if (yAxis === 'energy_keV')   return parseFloat(e.energy_keV.toFixed(4));
    if (yAxis === 'wavelength_pm') return parseFloat(e.wavelength_pm.toFixed(4));
    return e.sqrt_freq;
  });

  const yLabel = {
    sqrt_freq:      '√f  (Hz½)',
    energy_keV:     'Energía (keV)',
    wavelength_pm:  'Longitud de onda (pm)'
  }[yAxis];

  const ctx = document.getElementById('moseleyChart').getContext('2d');
  if (moseleyChartInstance) moseleyChartInstance.destroy();

  moseleyChartInstance = new Chart(ctx, {
    type: 'scatter',
    data: {
      datasets: [
        {
          label: 'Datos experimentales',
          data: Zs.map((z, i) => ({ x: z, y: yValues[i], sym: labels[i] })),
          backgroundColor: '#2563EB',
          pointRadius: 6,
          pointHoverRadius: 9,
        },
        {
          label: 'Ajuste lineal',
          data: linearFit(Zs, yValues),
          type: 'line',
          borderColor: '#10B981',
          borderWidth: 2,
          borderDash: [6, 4],
          pointRadius: 0,
          fill: false,
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        tooltip: {
          callbacks: {
            label: ctx => {
              if (ctx.dataset.label === 'Ajuste lineal') return null;
              const d = ctx.raw;
              return `${d.sym} (Z=${d.x}): ${d.y.toFixed(4)}`;
            }
          }
        },
        legend: { position: 'top' }
      },
      scales: {
        x: { title: { display: true, text: 'Número atómico Z', font: { size: 13 } }, grid: { color: '#F3F4F6' } },
        y: { title: { display: true, text: yLabel, font: { size: 13 } }, grid: { color: '#F3F4F6' } }
      }
    }
  });

  // linear regression info
  const { m, b, r2 } = linearRegression(Zs, yValues);
  const annotation = document.getElementById('chartAnnotation');
  annotation.innerHTML = `
    <strong>Ajuste lineal de Moseley:</strong> y = ${m.toExponential(3)} · Z + (${b.toExponential(3)}) &nbsp;|&nbsp;
    Coeficiente de determinación R² = <strong>${r2.toFixed(5)}</strong> 
    &nbsp;— La alta linealidad (R² ≈ 1) confirma la validez de la Ley de Moseley.
  `;
}

function linearFit(xs, ys) {
  const { m, b } = linearRegression(xs, ys);
  const xMin = Math.min(...xs), xMax = Math.max(...xs);
  return [{ x: xMin, y: m * xMin + b }, { x: xMax, y: m * xMax + b }];
}

function linearRegression(xs, ys) {
  const n  = xs.length;
  const mx = xs.reduce((a, v) => a + v, 0) / n;
  const my = ys.reduce((a, v) => a + v, 0) / n;
  let num = 0, den = 0;
  xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) ** 2; });
  const m = num / den;
  const b = my - m * mx;
  const ssTot = ys.reduce((a, y) => a + (y - my) ** 2, 0);
  const ssRes = ys.reduce((a, y, i) => a + (y - (m * xs[i] + b)) ** 2, 0);
  const r2 = 1 - ssRes / ssTot;
  return { m, b, r2 };
}

document.getElementById('buildGraphBtn').addEventListener('click', buildGraph);

// ===== COMPARE =====
const selectedChips = new Set();

document.querySelectorAll('.chip').forEach(chip => {
  chip.addEventListener('click', () => {
    const sym = chip.dataset.sym;
    if (selectedChips.has(sym)) {
      selectedChips.delete(sym);
      chip.classList.remove('selected');
    } else {
      selectedChips.add(sym);
      chip.classList.add('selected');
    }
  });
});

document.getElementById('clearCompare').addEventListener('click', () => {
  selectedChips.clear();
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('selected'));
  document.getElementById('compareTable').innerHTML = '';
});

document.getElementById('compareBtn').addEventListener('click', async () => {
  if (selectedChips.size === 0) { alert('Selecciona al menos un elemento.'); return; }
  const series = document.getElementById('compareSeries').value;
  const res = await fetch('/compare', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ elements: [...selectedChips], series })
  });
  const data = await res.json();
  renderCompareTable(data.results, series);
});

function renderCompareTable(results, series) {
  results.sort((a, b) => a.Z - b.Z);
  const tableDiv = document.getElementById('compareTable');
  tableDiv.innerHTML = `
    <table class="compare-table">
      <thead>
        <tr>
          <th>Símbolo</th>
          <th>Elemento</th>
          <th>Z</th>
          <th>Serie</th>
          <th>Frecuencia (Hz)</th>
          <th>√f (Hz½)</th>
          <th>λ (pm)</th>
          <th>Energía (keV)</th>
        </tr>
      </thead>
      <tbody>
        ${results.map(r => `
          <tr>
            <td class="sym-cell">${r.symbol}</td>
            <td style="font-family: var(--font-body)">${r.name}</td>
            <td>${r.Z}</td>
            <td>${series}α</td>
            <td>${r.freq.toExponential(4)}</td>
            <td>${r.sqrt_freq.toExponential(4)}</td>
            <td>${r.wavelength_pm.toFixed(4)}</td>
            <td>${r.energy_keV.toFixed(4)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

// ===== FOOTER YEAR =====
document.getElementById('year').textContent = new Date().getFullYear();

// ===== INIT GRAPH ON FIRST VISIT =====
document.querySelector('[data-tab="graph"]').addEventListener('click', () => {
  setTimeout(buildGraph, 100);
}, { once: true });
