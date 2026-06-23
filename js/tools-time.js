// ===========================================================
// tools-time.js — Age Calculator, Days Between Dates,
//                 World Clock, Pomodoro Timer
// ===========================================================

/* ================= Age Calculator ================= */
function calcAge() {
  const errEl = document.getElementById('age-error');
  showError(errEl, '');
  const resultBox = document.getElementById('age-result');

  const dobStr = document.getElementById('age-dob').value;
  const asOfStr = document.getElementById('age-asof').value;

  if (!dobStr) {
    showError(errEl, 'Enter a date of birth.');
    resultBox.style.display = 'none';
    return;
  }

  const dob = new Date(dobStr + 'T00:00:00');
  const asOf = asOfStr ? new Date(asOfStr + 'T00:00:00') : new Date();
  asOf.setHours(0, 0, 0, 0);

  if (dob > asOf) {
    showError(errEl, 'Date of birth must be on or before the "as of" date.');
    resultBox.style.display = 'none';
    return;
  }

  let years = asOf.getFullYear() - dob.getFullYear();
  let months = asOf.getMonth() - dob.getMonth();
  let days = asOf.getDate() - dob.getDate();

  if (days < 0) {
    months -= 1;
    const lastDayOfPrevMonth = new Date(asOf.getFullYear(), asOf.getMonth(), 0).getDate();
    days += lastDayOfPrevMonth;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalDays = Math.round((asOf - dob) / 86400000);

  let nextBday = new Date(asOf.getFullYear(), dob.getMonth(), dob.getDate());
  if (nextBday < asOf) {
    nextBday = new Date(asOf.getFullYear() + 1, dob.getMonth(), dob.getDate());
  }
  const daysToNextBday = Math.round((nextBday - asOf) / 86400000);

  const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  document.getElementById('age-ymd').textContent = `${years}y ${months}m ${days}d`;
  document.getElementById('age-totaldays').textContent = fmtNumber(totalDays) + ' days';
  document.getElementById('age-nextbday').textContent = daysToNextBday === 0 ? 'Today! 🎉' : `${daysToNextBday} days`;
  document.getElementById('age-weekday').textContent = weekdayNames[dob.getDay()];

  resultBox.style.display = 'block';
}

/* ================= Days Between Dates ================= */
function calcDaysBetween() {
  const errEl = document.getElementById('days-error');
  showError(errEl, '');
  const resultBox = document.getElementById('days-result');

  const fromStr = document.getElementById('days-from').value;
  const toStr = document.getElementById('days-to').value;

  if (!fromStr || !toStr) {
    showError(errEl, 'Pick both a "from" and a "to" date.');
    resultBox.style.display = 'none';
    return;
  }

  const from = new Date(fromStr + 'T00:00:00');
  const to = new Date(toStr + 'T00:00:00');
  const diffDays = Math.round((to - from) / 86400000);
  const absDays = Math.abs(diffDays);
  const weeks = Math.floor(absDays / 7);
  const remDays = absDays % 7;

  let businessDays = 0;
  const step = diffDays >= 0 ? 1 : -1;
  const cursor = new Date(from);
  for (let i = 0; i < absDays; i++) {
    cursor.setDate(cursor.getDate() + step);
    const dow = cursor.getDay();
    if (dow !== 0 && dow !== 6) businessDays++;
  }

  document.getElementById('days-total').textContent = absDays + (absDays === 1 ? ' day' : ' days');
  document.getElementById('days-weeks').textContent = `${weeks}w ${remDays}d`;
  document.getElementById('days-business').textContent = businessDays + (businessDays === 1 ? ' day' : ' days');
  resultBox.style.display = 'block';
}

/* ================= World Clock ================= */
const WORLD_CITIES = [
  { name: 'New York', tz: 'America/New_York' },
  { name: 'Los Angeles', tz: 'America/Los_Angeles' },
  { name: 'São Paulo', tz: 'America/Sao_Paulo' },
  { name: 'London', tz: 'Europe/London' },
  { name: 'Paris', tz: 'Europe/Paris' },
  { name: 'Berlin', tz: 'Europe/Berlin' },
  { name: 'Moscow', tz: 'Europe/Moscow' },
  { name: 'Johannesburg', tz: 'Africa/Johannesburg' },
  { name: 'Dubai', tz: 'Asia/Dubai' },
  { name: 'Mumbai / New Delhi', tz: 'Asia/Kolkata' },
  { name: 'Singapore', tz: 'Asia/Singapore' },
  { name: 'Hong Kong', tz: 'Asia/Hong_Kong' },
  { name: 'Tokyo', tz: 'Asia/Tokyo' },
  { name: 'Sydney', tz: 'Australia/Sydney' },
  { name: 'Auckland', tz: 'Pacific/Auckland' }
];

let activeClocks = [];
let clockIntervalId = null;

function populateCitySelect() {
  const select = document.getElementById('clock-city-select');
  select.innerHTML = WORLD_CITIES.map(c => `<option value="${c.tz}">${escapeHtml(c.name)}</option>`).join('');
}

function addClock(tz) {
  const city = WORLD_CITIES.find(c => c.tz === tz);
  if (!city || activeClocks.some(c => c.tz === tz)) return;
  activeClocks.push(city);
  renderClocks();
}

function removeClock(tz) {
  activeClocks = activeClocks.filter(c => c.tz !== tz);
  renderClocks();
}

function renderClocks() {
  const container = document.getElementById('clock-list');
  container.innerHTML = activeClocks.map(c => `
    <div>
      <span class="readout-label">${escapeHtml(c.name)}
        <button type="button" data-remove-tz="${c.tz}" style="background:none;border:none;color:#F0A48A;cursor:pointer;font-family:var(--mono);font-size:0.68rem;">✕ remove</button>
      </span>
      <span class="readout-value small" data-clock-time="${c.tz}">--:--:--</span>
      <div style="font-size:0.72rem;color:#9FAAB8;margin-top:0.15rem;" data-clock-date="${c.tz}"></div>
    </div>
  `).join('');
  container.querySelectorAll('[data-remove-tz]').forEach(btn => {
    btn.addEventListener('click', () => removeClock(btn.dataset.removeTz));
  });
  updateClockTimes();
}

function updateClockTimes() {
  const now = new Date();
  document.querySelectorAll('[data-clock-time]').forEach(el => {
    const tz = el.dataset.clockTime;
    try {
      el.textContent = now.toLocaleTimeString('en-US', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (e) { el.textContent = '—'; }
  });
  document.querySelectorAll('[data-clock-date]').forEach(el => {
    const tz = el.dataset.clockDate;
    try {
      el.textContent = now.toLocaleDateString('en-US', { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric' });
    } catch (e) { el.textContent = ''; }
  });
}

/* ================= Pomodoro / Countdown Timer ================= */
let timerTotalSeconds = 25 * 60;
let timerRemaining = timerTotalSeconds;
let timerIntervalId = null;

function formatTimerDisplay(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function updateTimerDisplay() {
  document.getElementById('timer-display').textContent = formatTimerDisplay(Math.max(0, timerRemaining));
}

function setTimerDuration(minutes) {
  clearInterval(timerIntervalId);
  timerIntervalId = null;
  timerTotalSeconds = minutes * 60;
  timerRemaining = timerTotalSeconds;
  updateTimerDisplay();
  document.getElementById('timer-status').textContent = '';
}

function playTimerBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach(delay => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.value = 0.15;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.25);
    });
  } catch (e) { /* Web Audio unavailable — fail silently */ }
}

function startTimer() {
  if (timerIntervalId) return;
  if (timerRemaining <= 0) timerRemaining = timerTotalSeconds;
  document.getElementById('timer-status').textContent = 'Running…';
  timerIntervalId = setInterval(() => {
    timerRemaining--;
    updateTimerDisplay();
    if (timerRemaining <= 0) {
      clearInterval(timerIntervalId);
      timerIntervalId = null;
      document.getElementById('timer-status').textContent = "Time's up!";
      playTimerBeep();
    }
  }, 1000);
}

function pauseTimer() {
  if (timerIntervalId) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
    document.getElementById('timer-status').textContent = 'Paused';
  }
}

function resetTimer() {
  clearInterval(timerIntervalId);
  timerIntervalId = null;
  timerRemaining = timerTotalSeconds;
  updateTimerDisplay();
  document.getElementById('timer-status').textContent = '';
}

/* ================= init ================= */
function initTimeTools() {
  // age calculator
  document.getElementById('age-asof').value = new Date().toISOString().slice(0, 10);
  document.getElementById('age-calculate').addEventListener('click', calcAge);

  // days between dates
  document.getElementById('days-from').value = new Date().toISOString().slice(0, 10);
  document.getElementById('days-calculate').addEventListener('click', calcDaysBetween);

  // world clock
  populateCitySelect();
  document.getElementById('clock-add').addEventListener('click', () => {
    addClock(document.getElementById('clock-city-select').value);
  });
  let localTz;
  try { localTz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { localTz = null; }
  const localCity = WORLD_CITIES.find(c => c.tz === localTz);
  if (localCity) addClock(localCity.tz);
  addClock('Asia/Kolkata');
  addClock('America/New_York');
  addClock('Europe/London');
  clockIntervalId = setInterval(updateClockTimes, 1000);

  // pomodoro timer
  document.querySelectorAll('[data-preset]').forEach(btn => {
    btn.addEventListener('click', () => setTimerDuration(parseInt(btn.dataset.preset, 10)));
  });
  document.getElementById('timer-set-custom').addEventListener('click', () => {
    const mins = parseInt(document.getElementById('timer-custom').value, 10);
    if (isFinite(mins) && mins > 0) setTimerDuration(mins);
  });
  document.getElementById('timer-start').addEventListener('click', startTimer);
  document.getElementById('timer-pause').addEventListener('click', pauseTimer);
  document.getElementById('timer-reset').addEventListener('click', resetTimer);
  updateTimerDisplay();
}
