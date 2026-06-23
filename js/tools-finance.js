// ===========================================================
// tools-finance.js — GST, EMI, Split the Bill, Percentage
// ===========================================================

/* ---------------- GST / Invoice Calculator ---------------- */
function calcGST() {
  const amount = parseFloat(document.getElementById('gst-amount').value);
  const rate = parseFloat(document.getElementById('gst-rate').value);
  const direction = document.getElementById('gst-direction').value;
  const split = document.getElementById('gst-split').value;
  const resultBox = document.getElementById('gst-result');

  if (!isFinite(amount) || amount < 0 || !isFinite(rate)) {
    resultBox.style.display = 'none';
    return;
  }

  let base, tax, total;
  if (direction === 'exclusive') {
    base = amount;
    tax = (base * rate) / 100;
    total = base + tax;
  } else {
    total = amount;
    base = total / (1 + rate / 100);
    tax = total - base;
  }

  document.getElementById('gst-base').textContent = fmtMoney(base);
  document.getElementById('gst-total').textContent = fmtMoney(total);

  const rowIntra = document.getElementById('gst-row-intra');
  const rowIntra2 = document.getElementById('gst-row-intra2');
  const rowInter = document.getElementById('gst-row-inter');

  if (split === 'intra') {
    rowIntra.style.display = '';
    rowIntra2.style.display = '';
    rowInter.style.display = 'none';
    document.getElementById('gst-cgst').textContent = fmtMoney(tax / 2);
    document.getElementById('gst-sgst').textContent = fmtMoney(tax / 2);
  } else {
    rowIntra.style.display = 'none';
    rowIntra2.style.display = 'none';
    rowInter.style.display = '';
    document.getElementById('gst-igst').textContent = fmtMoney(tax);
  }

  resultBox.style.display = 'block';
}

/* ---------------- EMI / Loan Calculator ---------------- */
function calcEMI() {
  const errEl = document.getElementById('emi-error');
  showError(errEl, '');
  const resultBox = document.getElementById('emi-result');

  const P = parseFloat(document.getElementById('emi-principal').value);
  const annualRate = parseFloat(document.getElementById('emi-rate').value);
  const tenureVal = parseFloat(document.getElementById('emi-tenure').value);
  const tenureUnit = document.getElementById('emi-tenure-unit').value;

  if (!isFinite(P) || P <= 0 || !isFinite(annualRate) || annualRate < 0 || !isFinite(tenureVal) || tenureVal <= 0) {
    showError(errEl, 'Enter a valid loan amount, interest rate, and tenure (all positive numbers).');
    resultBox.style.display = 'none';
    return;
  }

  const n = Math.max(1, Math.round(tenureUnit === 'years' ? tenureVal * 12 : tenureVal));
  const r = annualRate / 12 / 100;

  let emi;
  if (r === 0) {
    emi = P / n;
  } else {
    const factor = Math.pow(1 + r, n);
    emi = (P * r * factor) / (factor - 1);
  }

  const totalPayment = emi * n;
  const totalInterest = totalPayment - P;

  document.getElementById('emi-monthly').textContent = fmtMoney(emi);
  document.getElementById('emi-interest').textContent = fmtMoney(totalInterest);
  document.getElementById('emi-total').textContent = fmtMoney(totalPayment);
  resultBox.style.display = 'block';
}

/* ---------------- Split the Bill ---------------- */
let splitRowCount = 0;

function addPersonRow(name = '', amount = '') {
  splitRowCount++;
  const id = splitRowCount;
  const container = document.getElementById('split-people');
  const row = document.createElement('div');
  row.className = 'dyn-row';
  row.dataset.rowId = String(id);
  row.innerHTML = `
    <button class="remove-row" type="button" aria-label="Remove person">✕</button>
    <div class="row">
      <div class="field"><label>Name</label><input type="text" class="split-name" placeholder="e.g. Asha" value="${escapeHtml(name)}" /></div>
      <div class="field"><label>Subtotal (₹)</label><input type="number" class="split-amount" min="0" step="0.01" value="${escapeHtml(String(amount))}" /></div>
    </div>
  `;
  container.appendChild(row);
  row.querySelector('.remove-row').addEventListener('click', () => row.remove());
}

function calcSplit() {
  const errEl = document.getElementById('split-error');
  showError(errEl, '');
  const resultBox = document.getElementById('split-result');

  const rows = Array.from(document.querySelectorAll('#split-people .dyn-row'));
  const tip = parseFloat(document.getElementById('split-tip').value) || 0;
  const tax = parseFloat(document.getElementById('split-tax').value) || 0;

  const people = rows
    .map(row => ({
      name: row.querySelector('.split-name').value.trim() || 'Guest',
      amount: parseFloat(row.querySelector('.split-amount').value)
    }))
    .filter(p => isFinite(p.amount) && p.amount >= 0);

  if (people.length === 0) {
    showError(errEl, 'Add at least one person with a subtotal greater than 0.');
    resultBox.style.display = 'none';
    return;
  }

  const subtotal = people.reduce((s, p) => s + p.amount, 0);
  if (subtotal <= 0) {
    showError(errEl, 'Subtotals must add up to more than ₹0.');
    resultBox.style.display = 'none';
    return;
  }

  const multiplier = 1 + (tip + tax) / 100;
  const grandTotal = subtotal * multiplier;

  let html = '<div class="readout-grid">';
  people.forEach(p => {
    const share = p.amount * multiplier;
    html += `<div><span class="readout-label">${escapeHtml(p.name)}</span><span class="readout-value small">${fmtMoney(share)}</span></div>`;
  });
  html += `<div><span class="readout-label">Grand Total</span><span class="readout-value">${fmtMoney(grandTotal)}</span></div>`;
  html += '</div>';
  resultBox.innerHTML = html;
  resultBox.style.display = 'block';
}

/* ---------------- Percentage Calculator ---------------- */
function wirePercentage() {
  const x1 = document.getElementById('pct1-x');
  const y1 = document.getElementById('pct1-y');
  const r1 = document.getElementById('pct1-result');
  function calc1() {
    const x = parseFloat(x1.value), y = parseFloat(y1.value);
    r1.textContent = (isFinite(x) && isFinite(y)) ? fmtNumber((x / 100) * y) : '—';
  }
  x1.addEventListener('input', calc1);
  y1.addEventListener('input', calc1);

  const x2 = document.getElementById('pct2-x');
  const y2 = document.getElementById('pct2-y');
  const r2 = document.getElementById('pct2-result');
  function calc2() {
    const x = parseFloat(x2.value), y = parseFloat(y2.value);
    r2.textContent = (isFinite(x) && isFinite(y) && y !== 0) ? fmtNumber((x / y) * 100) + '%' : '—';
  }
  x2.addEventListener('input', calc2);
  y2.addEventListener('input', calc2);

  const x3 = document.getElementById('pct3-x');
  const p3 = document.getElementById('pct3-percent');
  const d3 = document.getElementById('pct3-direction');
  const r3 = document.getElementById('pct3-result');
  function calc3() {
    const x = parseFloat(x3.value), p = parseFloat(p3.value);
    if (!isFinite(x) || !isFinite(p)) { r3.textContent = '—'; return; }
    const result = d3.value === 'increase' ? x * (1 + p / 100) : x * (1 - p / 100);
    r3.textContent = fmtNumber(result);
  }
  x3.addEventListener('input', calc3);
  p3.addEventListener('input', calc3);
  d3.addEventListener('change', calc3);
}

/* ---------------- Income Tax Calculator (India) ---------------- */
// FY 2026-27 (= FY 2025-26 slabs, unchanged per Budget 2026)
const NEW_REGIME_SLABS = [
  [400000, 0], [800000, 0.05], [1200000, 0.10], [1600000, 0.15],
  [2000000, 0.20], [2400000, 0.25], [Infinity, 0.30]
];

function oldRegimeSlabs(ageGroup) {
  if (ageGroup === 'senior') return [[300000, 0], [500000, 0.05], [1000000, 0.20], [Infinity, 0.30]];
  if (ageGroup === 'supersenior') return [[500000, 0], [1000000, 0.20], [Infinity, 0.30]];
  return [[250000, 0], [500000, 0.05], [1000000, 0.20], [Infinity, 0.30]];
}

function slabTax(income, slabs) {
  let tax = 0;
  let lower = 0;
  for (const [upper, rate] of slabs) {
    if (income <= lower) break;
    tax += (Math.min(income, upper) - lower) * rate;
    lower = upper;
    if (income <= upper) break;
  }
  return tax;
}

function surchargeRate(income, regime) {
  if (regime === 'old' && income > 50000000) return 0.37; // >5Cr, old regime only
  if (income > 20000000) return 0.25; // >2Cr
  if (income > 10000000) return 0.15; // >1Cr
  if (income > 5000000) return 0.10;  // >50L
  return 0;
}

function computeRegimeTax(taxableIncome, slabs, rebateThreshold, regime) {
  if (taxableIncome <= 0) return 0;
  const normalTax = slabTax(taxableIncome, slabs);
  let tax;
  if (taxableIncome <= rebateThreshold) {
    tax = 0; // full Section 87A rebate
  } else {
    const excess = taxableIncome - rebateThreshold;
    tax = Math.min(normalTax, excess); // marginal relief just above the rebate threshold
  }
  const surch = tax * surchargeRate(taxableIncome, regime);
  const cess = (tax + surch) * 0.04;
  return tax + surch + cess;
}

function calcIncomeTax() {
  const errEl = document.getElementById('tax-error');
  showError(errEl, '');
  const resultBox = document.getElementById('tax-result');

  const grossIncome = parseFloat(document.getElementById('tax-income').value);
  const ageGroup = document.getElementById('tax-age').value;
  const isSalaried = document.getElementById('tax-salaried').checked;
  const oldDeductions = parseFloat(document.getElementById('tax-deductions').value) || 0;

  if (!isFinite(grossIncome) || grossIncome <= 0) {
    showError(errEl, 'Enter a valid annual gross income.');
    resultBox.style.display = 'none';
    return;
  }

  const newTaxable = Math.max(0, grossIncome - (isSalaried ? 75000 : 0));
  const oldTaxable = Math.max(0, grossIncome - (isSalaried ? 50000 : 0) - Math.max(0, oldDeductions));

  const newTax = computeRegimeTax(newTaxable, NEW_REGIME_SLABS, 1200000, 'new');
  const oldTax = computeRegimeTax(oldTaxable, oldRegimeSlabs(ageGroup), 500000, 'old');

  document.getElementById('tax-old').textContent = fmtMoney(oldTax);
  document.getElementById('tax-new').textContent = fmtMoney(newTax);

  const diff = Math.abs(oldTax - newTax);
  let winnerText;
  if (Math.round(oldTax) === Math.round(newTax)) winnerText = 'Equal';
  else winnerText = (newTax < oldTax ? 'New' : 'Old') + ' by ' + fmtMoney(diff);
  document.getElementById('tax-winner').textContent = winnerText;

  resultBox.style.display = 'block';
}

/* ---------------- Discount / Sale Price Calculator ---------------- */
function calcDiscount() {
  const price = parseFloat(document.getElementById('discount-price').value);
  const pct1 = Math.min(100, Math.max(0, parseFloat(document.getElementById('discount-pct1').value) || 0));
  const pct2 = Math.min(100, Math.max(0, parseFloat(document.getElementById('discount-pct2').value) || 0));

  const finalEl = document.getElementById('discount-final');
  const savingsEl = document.getElementById('discount-savings');
  const effEl = document.getElementById('discount-effective');

  if (!isFinite(price) || price < 0) {
    finalEl.textContent = '—'; savingsEl.textContent = '—'; effEl.textContent = '—';
    return;
  }

  const afterFirst = price * (1 - pct1 / 100);
  const afterSecond = afterFirst * (1 - pct2 / 100);
  const savings = price - afterSecond;
  const effectivePct = price > 0 ? (savings / price) * 100 : 0;

  finalEl.textContent = fmtMoney(afterSecond);
  savingsEl.textContent = fmtMoney(savings);
  effEl.textContent = fmtNumber(effectivePct, 1) + '%';
}

/* ---------------- init ---------------- */
function initFinanceTools() {
  document.getElementById('gst-calculate').addEventListener('click', calcGST);

  document.getElementById('emi-calculate').addEventListener('click', calcEMI);

  document.getElementById('split-add-person').addEventListener('click', () => addPersonRow());
  document.getElementById('split-calculate').addEventListener('click', calcSplit);
  addPersonRow('Person 1', '');
  addPersonRow('Person 2', '');

  wirePercentage();

  document.getElementById('tax-calculate').addEventListener('click', calcIncomeTax);

  ['discount-price', 'discount-pct1', 'discount-pct2'].forEach(id => {
    document.getElementById(id).addEventListener('input', calcDiscount);
  });
}
