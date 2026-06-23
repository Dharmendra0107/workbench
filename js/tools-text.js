// ===========================================================
// tools-text.js — JSON formatter, word counter, case converter,
//                 meta tag generator, password generator
// ===========================================================

/* ---------------- JSON Formatter ---------------- */
function formatJSON(minify) {
  const input = document.getElementById('json-input').value;
  const errEl = document.getElementById('json-error');
  const outEl = document.getElementById('json-output');
  showError(errEl, '');

  if (!input.trim()) {
    showError(errEl, 'Paste some JSON first.');
    outEl.style.display = 'none';
    return;
  }

  try {
    const parsed = JSON.parse(input);
    outEl.textContent = minify ? JSON.stringify(parsed) : JSON.stringify(parsed, null, 2);
    outEl.style.display = 'block';
  } catch (e) {
    outEl.style.display = 'none';
    showError(errEl, 'Invalid JSON — ' + e.message);
  }
}

function clearJSON() {
  document.getElementById('json-input').value = '';
  document.getElementById('json-output').style.display = 'none';
  showError(document.getElementById('json-error'), '');
}

/* ---------------- Word & Character Counter ---------------- */
function updateWordCount() {
  const text = document.getElementById('words-input').value;
  const trimmed = text.trim();
  const words = trimmed.length ? trimmed.split(/\s+/).filter(Boolean) : [];
  const chars = text.length;
  const charsNoSpace = text.replace(/\s/g, '').length;
  const sentences = trimmed.length
    ? (trimmed.match(/[^.!?]+[.!?]+/g) || [trimmed]).length
    : 0;
  const paragraphs = trimmed.length
    ? trimmed.split(/\n\s*\n/).filter(p => p.trim().length).length
    : 0;
  const readingTime = words.length ? Math.max(1, Math.ceil(words.length / 200)) : 0;

  document.getElementById('words-count').textContent = words.length;
  document.getElementById('chars-count').textContent = chars;
  document.getElementById('chars-nospace').textContent = charsNoSpace;
  document.getElementById('sentences-count').textContent = sentences;
  document.getElementById('paragraphs-count').textContent = paragraphs;
  document.getElementById('reading-time').textContent = readingTime + ' min';
}

/* ---------------- Text Case Converter ---------------- */
function toTitleCase(str) {
  return str.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}
function toSentenceCase(str) {
  const lower = str.toLowerCase();
  return lower.replace(/(^\s*\w|[.!?]\s+\w)/g, c => c.toUpperCase());
}
function toCamelCase(str) {
  const result = str
    .trim()
    .toLowerCase()
    .replace(/[^a-zA-Z0-9]+(.)/g, (m, chr) => chr.toUpperCase());
  return result.charAt(0).toLowerCase() + result.slice(1);
}
function toSnakeCase(str) {
  return str.trim().toLowerCase().replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}
function toKebabCase(str) {
  return str.trim().toLowerCase().replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function applyCase(type) {
  const input = document.getElementById('case-input').value;
  const out = document.getElementById('case-output');
  let result;
  switch (type) {
    case 'upper': result = input.toUpperCase(); break;
    case 'lower': result = input.toLowerCase(); break;
    case 'title': result = toTitleCase(input); break;
    case 'sentence': result = toSentenceCase(input); break;
    case 'camel': result = toCamelCase(input); break;
    case 'snake': result = toSnakeCase(input); break;
    case 'kebab': result = toKebabCase(input); break;
    default: result = input;
  }
  out.value = result;
}

/* ---------------- Meta Tag Generator ---------------- */
function generateMetaTags() {
  const title = document.getElementById('seo-title').value.trim();
  const desc = document.getElementById('seo-desc').value.trim();
  const keywords = document.getElementById('seo-keywords').value.trim();
  const author = document.getElementById('seo-author').value.trim();
  const canonical = document.getElementById('seo-canonical').value.trim();
  const ogTitle = document.getElementById('seo-og-title').value.trim() || title;
  const ogType = document.getElementById('seo-og-type').value;
  const ogDesc = document.getElementById('seo-og-desc').value.trim() || desc;
  const ogImage = document.getElementById('seo-og-image').value.trim();
  const twitterCard = document.getElementById('seo-twitter-card').value;
  const twitterHandle = document.getElementById('seo-twitter-handle').value.trim();

  const lines = [];
  if (title) lines.push(`<title>${escapeHtml(title)}</title>`);
  if (desc) lines.push(`<meta name="description" content="${escapeHtml(desc)}">`);
  if (keywords) lines.push(`<meta name="keywords" content="${escapeHtml(keywords)}">`);
  if (author) lines.push(`<meta name="author" content="${escapeHtml(author)}">`);
  if (canonical) lines.push(`<link rel="canonical" href="${escapeHtml(canonical)}">`);
  lines.push('');
  if (ogTitle) lines.push(`<meta property="og:title" content="${escapeHtml(ogTitle)}">`);
  if (ogDesc) lines.push(`<meta property="og:description" content="${escapeHtml(ogDesc)}">`);
  lines.push(`<meta property="og:type" content="${ogType}">`);
  if (ogImage) lines.push(`<meta property="og:image" content="${escapeHtml(ogImage)}">`);
  if (canonical) lines.push(`<meta property="og:url" content="${escapeHtml(canonical)}">`);
  lines.push('');
  lines.push(`<meta name="twitter:card" content="${twitterCard}">`);
  if (twitterHandle) lines.push(`<meta name="twitter:site" content="${escapeHtml(twitterHandle)}">`);
  if (ogTitle) lines.push(`<meta name="twitter:title" content="${escapeHtml(ogTitle)}">`);
  if (ogDesc) lines.push(`<meta name="twitter:description" content="${escapeHtml(ogDesc)}">`);
  if (ogImage) lines.push(`<meta name="twitter:image" content="${escapeHtml(ogImage)}">`);

  const out = document.getElementById('seo-output');
  out.textContent = lines.filter((l, i) => !(l === '' && lines[i - 1] === '')).join('\n').trim();
  out.style.display = 'block';
  document.getElementById('seo-copy').style.display = 'inline-block';
}

/* ---------------- Password Generator ---------------- */
function generatePassword() {
  const errEl = document.getElementById('pwd-error');
  showError(errEl, '');
  const resultBox = document.getElementById('pwd-result');

  const length = parseInt(document.getElementById('pwd-length').value, 10);
  const useUpper = document.getElementById('pwd-upper').checked;
  const useLower = document.getElementById('pwd-lower').checked;
  const useNumbers = document.getElementById('pwd-numbers').checked;
  const useSymbols = document.getElementById('pwd-symbols').checked;

  const sets = [];
  if (useUpper) sets.push('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  if (useLower) sets.push('abcdefghijklmnopqrstuvwxyz');
  if (useNumbers) sets.push('0123456789');
  if (useSymbols) sets.push('!@#$%^&*()-_=+[]{};:,.<>?');

  if (sets.length === 0) {
    showError(errEl, 'Select at least one character type.');
    resultBox.style.display = 'none';
    document.getElementById('pwd-copy').style.display = 'none';
    return;
  }

  const allChars = sets.join('');
  const randoms = new Uint32Array(Math.max(length, sets.length));
  crypto.getRandomValues(randoms);

  // guarantee at least one character from each selected set
  const passwordChars = sets.map((set, i) => set[randoms[i] % set.length]);
  for (let i = passwordChars.length; i < length; i++) {
    passwordChars.push(allChars[randoms[i] % allChars.length]);
  }

  // Fisher-Yates shuffle with fresh secure randomness
  const shuffleRandoms = new Uint32Array(passwordChars.length);
  crypto.getRandomValues(shuffleRandoms);
  for (let i = passwordChars.length - 1; i > 0; i--) {
    const j = shuffleRandoms[i] % (i + 1);
    [passwordChars[i], passwordChars[j]] = [passwordChars[j], passwordChars[i]];
  }

  const password = passwordChars.slice(0, length).join('');
  document.getElementById('pwd-output').textContent = password;
  resultBox.style.display = 'block';
  document.getElementById('pwd-copy').style.display = 'inline-block';

  const entropy = length * Math.log2(allChars.length || 1);
  let pct, label, color;
  if (entropy < 40) { pct = 25; label = 'Weak'; color = '#B5482F'; }
  else if (entropy < 60) { pct = 50; label = 'Fair'; color = '#C77D2E'; }
  else if (entropy < 80) { pct = 75; label = 'Strong'; color = '#2F8F6F'; }
  else { pct = 100; label = 'Very strong'; color = '#2F8F6F'; }

  const fill = document.getElementById('pwd-strength-fill');
  fill.style.width = pct + '%';
  fill.style.background = color;
  document.getElementById('pwd-strength-label').textContent = `${label} · ~${Math.round(entropy)} bits of entropy`;
}

/* ---------------- init ---------------- */
function initTextTools() {
  document.getElementById('json-format').addEventListener('click', () => formatJSON(false));
  document.getElementById('json-minify').addEventListener('click', () => formatJSON(true));
  document.getElementById('json-clear').addEventListener('click', clearJSON);

  document.getElementById('words-input').addEventListener('input', updateWordCount);
  updateWordCount();

  document.querySelectorAll('[data-case]').forEach(btn => {
    btn.addEventListener('click', () => applyCase(btn.dataset.case));
  });
  document.getElementById('case-copy').addEventListener('click', async (e) => {
    const text = document.getElementById('case-output').value;
    if (!text) return;
    await copyText(text);
    flashButton(e.target);
  });

  document.getElementById('seo-generate').addEventListener('click', generateMetaTags);
  document.getElementById('seo-copy').addEventListener('click', async (e) => {
    const text = document.getElementById('seo-output').textContent;
    if (!text) return;
    await copyText(text);
    flashButton(e.target);
  });

  const pwdLength = document.getElementById('pwd-length');
  pwdLength.addEventListener('input', () => {
    document.getElementById('pwd-length-display').textContent = pwdLength.value;
  });
  document.getElementById('pwd-generate').addEventListener('click', generatePassword);
  document.getElementById('pwd-copy').addEventListener('click', async (e) => {
    const text = document.getElementById('pwd-output').textContent;
    if (!text || text === '—') return;
    await copyText(text);
    flashButton(e.target);
  });
}
