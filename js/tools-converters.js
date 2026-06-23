// ===========================================================
// tools-converters.js — Unit, Currency, Age, BMI
// ===========================================================

/* ---------------- Unit Converter ---------------- */
const unitDefs = {
  length: {
    units: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mile: 1609.344, yard: 0.9144, foot: 0.3048, inch: 0.0254 },
    labels: { m: 'Meters', km: 'Kilometers', cm: 'Centimeters', mm: 'Millimeters', mile: 'Miles', yard: 'Yards', foot: 'Feet', inch: 'Inches' }
  },
  weight: {
    units: { kg: 1, g: 0.001, mg: 0.000001, lb: 0.45359237, oz: 0.0283495231 },
    labels: { kg: 'Kilograms', g: 'Grams', mg: 'Milligrams', lb: 'Pounds', oz: 'Ounces' }
  },
  volume: {
    units: { l: 1, ml: 0.001, gallon: 3.785411784, cup: 0.2365882365 },
    labels: { l: 'Liters', ml: 'Milliliters', gallon: 'Gallons (US)', cup: 'Cups (US)' }
  },
  temperature: {
    units: {},
    labels: { celsius: 'Celsius (°C)', fahrenheit: 'Fahrenheit (°F)', kelvin: 'Kelvin (K)' }
  }
};

function convertTemp(value, from, to) {
  let c;
  if (from === 'celsius') c = value;
  else if (from === 'fahrenheit') c = ((value - 32) * 5) / 9;
  else c = value - 273.15; // kelvin

  if (to === 'celsius') return c;
  if (to === 'fahrenheit') return (c * 9) / 5 + 32;
  return c + 273.15; // kelvin
}

function populateUnitSelects() {
  const category = document.getElementById('unit-category').value;
  const def = unitDefs[category];
  const fromSel = document.getElementById('unit-from');
  const toSel = document.getElementById('unit-to');
  const keys = Object.keys(def.labels);
  const optionsHtml = keys.map(k => `<option value="${k}">${def.labels[k]}</option>`).join('');
  fromSel.innerHTML = optionsHtml;
  toSel.innerHTML = optionsHtml;
  fromSel.selectedIndex = 0;
  toSel.selectedIndex = keys.length > 1 ? 1 : 0;
  computeUnit();
}

function computeUnit() {
  const category = document.getElementById('unit-category').value;
  const def = unitDefs[category];
  const value = parseFloat(document.getElementById('unit-value').value);
  const from = document.getElementById('unit-from').value;
  const to = document.getElementById('unit-to').value;
  const resultEl = document.getElementById('unit-result');

  if (!isFinite(value)) { resultEl.textContent = '—'; return; }

  let result;
  if (category === 'temperature') {
    result = convertTemp(value, from, to);
  } else {
    const baseVal = value * def.units[from];
    result = baseVal / def.units[to];
  }
  resultEl.textContent = fmtNumber(result, 4);
}

/* ---------------- Currency Converter ---------------- */
const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD', 'CHF', 'CNY', 'SGD', 'AED'];

function populateCurrencySelects() {
  const fromSel = document.getElementById('fx-from');
  const toSel = document.getElementById('fx-to');
  const opts = CURRENCIES.map(c => `<option value="${c}">${c}</option>`).join('');
  fromSel.innerHTML = opts;
  toSel.innerHTML = opts;
  fromSel.value = 'USD';
  toSel.value = 'INR';
}

async function convertCurrency() {
  const errEl = document.getElementById('fx-error');
  showError(errEl, '');
  const resultBox = document.getElementById('fx-result-box');
  const amount = parseFloat(document.getElementById('fx-amount').value);
  const from = document.getElementById('fx-from').value;
  const to = document.getElementById('fx-to').value;
  const btn = document.getElementById('fx-convert');

  if (!isFinite(amount) || amount < 0) {
    showError(errEl, 'Enter a valid amount.');
    resultBox.style.display = 'none';
    return;
  }

  if (from === to) {
    document.getElementById('fx-result').textContent = fmtNumber(amount) + ' ' + to;
    document.getElementById('fx-rate-note').textContent = 'Same currency on both sides — nothing to convert.';
    resultBox.style.display = 'block';
    return;
  }

  const originalLabel = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Converting…';
  try {
    const res = await fetch(`https://api.frankfurter.app/latest?amount=${amount}&from=${from}&to=${to}`);
    if (!res.ok) throw new Error('bad response');
    const data = await res.json();
    const converted = data.rates[to];
    document.getElementById('fx-result').textContent = fmtNumber(converted) + ' ' + to;
    const unitRate = amount > 0 ? converted / amount : 0;
    document.getElementById('fx-rate-note').textContent =
      `Rate date: ${data.date} · 1 ${from} = ${fmtNumber(unitRate, 4)} ${to} (frankfurter.app, ECB reference rates)`;
    resultBox.style.display = 'block';
  } catch (e) {
    showError(errEl, "Couldn't reach the exchange rate service. Check your internet connection and try again.");
    resultBox.style.display = 'none';
  } finally {
    btn.disabled = false;
    btn.textContent = originalLabel;
  }
}

/* ---------------- BMI Calculator ---------------- */
function calcBMI() {
  const errEl = document.getElementById('bmi-error');
  showError(errEl, '');
  const resultBox = document.getElementById('bmi-result');
  const unit = document.getElementById('bmi-unit').value;

  let heightM, weightKg;
  if (unit === 'metric') {
    const cm = parseFloat(document.getElementById('bmi-height-cm').value);
    const kg = parseFloat(document.getElementById('bmi-weight-kg').value);
    if (!isFinite(cm) || cm <= 0 || !isFinite(kg) || kg <= 0) {
      showError(errEl, 'Enter a valid height and weight.');
      resultBox.style.display = 'none';
      return;
    }
    heightM = cm / 100;
    weightKg = kg;
  } else {
    const ft = parseFloat(document.getElementById('bmi-height-ft').value) || 0;
    const inch = parseFloat(document.getElementById('bmi-height-in').value) || 0;
    const lb = parseFloat(document.getElementById('bmi-weight-lb').value);
    const totalInches = ft * 12 + inch;
    if (totalInches <= 0 || !isFinite(lb) || lb <= 0) {
      showError(errEl, 'Enter a valid height and weight.');
      resultBox.style.display = 'none';
      return;
    }
    heightM = totalInches * 0.0254;
    weightKg = lb * 0.45359237;
  }

  const bmi = weightKg / (heightM * heightM);
  let category;
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi < 25) category = 'Normal range';
  else if (bmi < 30) category = 'Overweight';
  else category = 'Obese';

  document.getElementById('bmi-value').textContent = fmtNumber(bmi, 1);
  document.getElementById('bmi-category').textContent = category;
  resultBox.style.display = 'block';
}

/* ---------------- init ---------------- */
function initConverterTools() {
  // unit converter
  populateUnitSelects();
  document.getElementById('unit-category').addEventListener('change', populateUnitSelects);
  document.getElementById('unit-value').addEventListener('input', computeUnit);
  document.getElementById('unit-from').addEventListener('change', computeUnit);
  document.getElementById('unit-to').addEventListener('change', computeUnit);

  // currency converter
  populateCurrencySelects();
  document.getElementById('fx-convert').addEventListener('click', convertCurrency);

  // BMI calculator
  const bmiUnitSel = document.getElementById('bmi-unit');
  bmiUnitSel.addEventListener('change', () => {
    const isMetric = bmiUnitSel.value === 'metric';
    document.getElementById('bmi-metric-fields').style.display = isMetric ? '' : 'none';
    document.getElementById('bmi-imperial-fields').style.display = isMetric ? 'none' : '';
  });
  document.getElementById('bmi-calculate').addEventListener('click', calcBMI);
}
