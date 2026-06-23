// ===========================================================
// tools-media.js — Image Compressor, PDF Merger, QR Generator,
//                  Color Palette Generator, Resume Builder
// ===========================================================

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

/* ================= Image Compressor ================= */
let currentImageFile = null;
let compressedBlobUrl = null;

function handleImageSelect(e) {
  const file = e.target.files[0] || null;
  showError(document.getElementById('img-error'), '');
  document.getElementById('img-result').style.display = 'none';
  document.getElementById('img-compress').disabled = !file;
  currentImageFile = file;
}

function compressImage() {
  const errEl = document.getElementById('img-error');
  showError(errEl, '');
  if (!currentImageFile) return;

  const quality = parseInt(document.getElementById('img-quality').value, 10) / 100;
  const maxWidthInput = document.getElementById('img-maxwidth').value;
  const maxWidth = maxWidthInput ? parseInt(maxWidthInput, 10) : null;

  const reader = new FileReader();
  reader.onload = (evt) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (maxWidth && width > maxWidth) {
        height = Math.round((maxWidth / width) * height);
        width = maxWidth;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob((blob) => {
        if (!blob) {
          showError(errEl, 'Could not compress this image. Try a different file.');
          return;
        }
        if (compressedBlobUrl) URL.revokeObjectURL(compressedBlobUrl);
        compressedBlobUrl = URL.createObjectURL(blob);

        const originalSize = currentImageFile.size;
        const compressedSize = blob.size;
        const reduction = originalSize > 0 ? (1 - compressedSize / originalSize) * 100 : 0;

        document.getElementById('img-original-size').textContent = formatBytes(originalSize);
        document.getElementById('img-compressed-size').textContent = formatBytes(compressedSize);
        document.getElementById('img-reduction').textContent =
          (reduction >= 0 ? '−' : '+') + Math.abs(reduction).toFixed(1) + '%';

        const downloadLink = document.getElementById('img-download');
        downloadLink.href = compressedBlobUrl;
        const baseName = currentImageFile.name.replace(/\.[^.]+$/, '') || 'image';
        downloadLink.download = baseName + '-compressed.jpg';

        document.getElementById('img-result').style.display = 'block';
      }, 'image/jpeg', quality);
    };
    img.onerror = () => showError(errEl, 'Could not read this image file.');
    img.src = evt.target.result;
  };
  reader.onerror = () => showError(errEl, 'Could not read this image file.');
  reader.readAsDataURL(currentImageFile);
}

/* ================= PDF Merger ================= */
let pdfFiles = [];

function renderPdfFileList() {
  const list = document.getElementById('pdf-file-list');
  list.innerHTML = '';
  pdfFiles.forEach((file, idx) => {
    const li = document.createElement('li');
    li.innerHTML = `<span>${idx + 1}. ${escapeHtml(file.name)} (${formatBytes(file.size)})</span>
      <span class="file-actions">
        <button type="button" data-action="up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
        <button type="button" data-action="down" data-idx="${idx}" ${idx === pdfFiles.length - 1 ? 'disabled' : ''}>↓</button>
        <button type="button" data-action="remove" data-idx="${idx}">Remove</button>
      </span>`;
    list.appendChild(li);
  });
  document.getElementById('pdf-merge').disabled = pdfFiles.length < 2;
}

function handlePdfSelect(e) {
  pdfFiles = pdfFiles.concat(Array.from(e.target.files));
  renderPdfFileList();
  e.target.value = '';
}

function handlePdfListClick(e) {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const idx = parseInt(btn.dataset.idx, 10);
  const action = btn.dataset.action;
  if (action === 'remove') {
    pdfFiles.splice(idx, 1);
  } else if (action === 'up' && idx > 0) {
    [pdfFiles[idx - 1], pdfFiles[idx]] = [pdfFiles[idx], pdfFiles[idx - 1]];
  } else if (action === 'down' && idx < pdfFiles.length - 1) {
    [pdfFiles[idx + 1], pdfFiles[idx]] = [pdfFiles[idx], pdfFiles[idx + 1]];
  }
  renderPdfFileList();
}

async function mergePdfs() {
  const errEl = document.getElementById('pdf-error');
  showError(errEl, '');
  const statusEl = document.getElementById('pdf-status');
  const downloadRow = document.getElementById('pdf-download-row');
  downloadRow.style.display = 'none';
  statusEl.textContent = '';

  if (pdfFiles.length < 2) {
    showError(errEl, 'Add at least two PDF files to merge.');
    return;
  }
  if (typeof window.PDFLib === 'undefined') {
    showError(errEl, 'The PDF engine failed to load. Check your internet connection and reload the page.');
    return;
  }

  statusEl.textContent = 'Merging…';
  try {
    const { PDFDocument } = window.PDFLib;
    const mergedPdf = await PDFDocument.create();
    for (const file of pdfFiles) {
      const bytes = await file.arrayBuffer();
      const pdf = await PDFDocument.load(bytes);
      const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
      pages.forEach(p => mergedPdf.addPage(p));
    }
    const mergedBytes = await mergedPdf.save();
    const blob = new Blob([mergedBytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    document.getElementById('pdf-download').href = url;
    statusEl.textContent = `Done — merged ${pdfFiles.length} files into one PDF.`;
    downloadRow.style.display = 'flex';
  } catch (e) {
    statusEl.textContent = '';
    showError(errEl, "Couldn't merge these PDFs — one of the files may be corrupted or password-protected.");
  }
}

/* ================= QR Code Generator ================= */
async function generateQR() {
  const errEl = document.getElementById('qr-error');
  showError(errEl, '');
  const text = document.getElementById('qr-text').value.trim();
  const wrap = document.getElementById('qr-canvas-wrap');
  const downloadRow = document.getElementById('qr-download-row');
  downloadRow.style.display = 'none';
  wrap.innerHTML = '';

  if (!text) {
    showError(errEl, 'Enter some text or a URL first.');
    return;
  }
  if (typeof window.QRCode === 'undefined') {
    showError(errEl, 'The QR engine failed to load. Check your internet connection and reload the page.');
    return;
  }

  const size = parseInt(document.getElementById('qr-size').value, 10);
  const ecl = document.getElementById('qr-ecl').value;
  const fg = document.getElementById('qr-fg').value;
  const bg = document.getElementById('qr-bg').value;

  const canvas = document.createElement('canvas');
  wrap.appendChild(canvas);

  try {
    await window.QRCode.toCanvas(canvas, text, {
      width: size,
      margin: 1,
      errorCorrectionLevel: ecl,
      color: { dark: fg, light: bg }
    });
    const downloadLink = document.getElementById('qr-download');
    downloadLink.href = canvas.toDataURL('image/png');
    downloadRow.style.display = 'flex';
  } catch (e) {
    showError(errEl, 'Could not generate a QR code for that input — try shorter text.');
  }
}

/* ================= Color Palette Generator ================= */
function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s;
  const l = (max + min) / 2;
  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      default: h = (r - g) / d + 4; break;
    }
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.min(100, Math.max(0, s)) / 100;
  l = Math.min(100, Math.max(0, l)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r, g, b;
  if (h < 60) { r = c; g = x; b = 0; }
  else if (h < 120) { r = x; g = c; b = 0; }
  else if (h < 180) { r = 0; g = c; b = x; }
  else if (h < 240) { r = 0; g = x; b = c; }
  else if (h < 300) { r = x; g = 0; b = c; }
  else { r = c; g = 0; b = x; }
  const toHex = v => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return '#' + toHex(r) + toHex(g) + toHex(b);
}

function renderSwatches(colors) {
  const container = document.getElementById('hex-swatches');
  container.innerHTML = '';
  colors.forEach(hex => {
    const sw = document.createElement('div');
    sw.className = 'swatch';
    sw.innerHTML = `<div class="swatch-fill" style="background:${hex}"></div><div class="swatch-code">${hex.toUpperCase()}</div>`;
    sw.addEventListener('click', async () => {
      await copyText(hex.toUpperCase());
      const codeEl = sw.querySelector('.swatch-code');
      const original = codeEl.textContent;
      codeEl.textContent = 'Copied!';
      setTimeout(() => { codeEl.textContent = original; }, 1000);
    });
    container.appendChild(sw);
  });
}

function generateFromBase() {
  const base = document.getElementById('hex-base').value;
  const [h, s, l] = hexToHsl(base);
  const palette = [
    base,
    hslToHex(h, s, Math.max(15, l - 20)),
    hslToHex(h, s, Math.min(90, l + 20)),
    hslToHex(h + 180, s, l),
    hslToHex(h + 30, Math.max(20, s - 10), l)
  ];
  renderSwatches(palette);
}

function generateRandomPalette() {
  const baseHue = Math.random() * 360;
  const palette = [];
  for (let i = 0; i < 5; i++) {
    const hue = (baseHue + i * (360 / 5) + (Math.random() * 20 - 10) + 360) % 360;
    const sat = 55 + Math.random() * 20;
    const light = 45 + Math.random() * 20;
    palette.push(hslToHex(hue, sat, light));
  }
  renderSwatches(palette);
}

/* ================= Resume Builder ================= */
function addExpRow(data = {}) {
  const container = document.getElementById('cv-exp-list');
  const row = document.createElement('div');
  row.className = 'dyn-row';
  row.innerHTML = `
    <button class="remove-row" type="button" aria-label="Remove experience">✕</button>
    <div class="row">
      <div class="field"><label>Company</label><input type="text" class="cv-exp-company" value="${escapeHtml(data.company || '')}" placeholder="Acme Corp" /></div>
      <div class="field"><label>Role</label><input type="text" class="cv-exp-role" value="${escapeHtml(data.role || '')}" placeholder="Software Engineer" /></div>
      <div class="field"><label>Duration</label><input type="text" class="cv-exp-duration" value="${escapeHtml(data.duration || '')}" placeholder="Jan 2023 – Present" /></div>
    </div>
    <div class="field"><label>Highlights (one per line)</label><textarea class="cv-exp-bullets" rows="3" placeholder="Shipped a feature that improved signups by 20%">${escapeHtml(data.bullets || '')}</textarea></div>
  `;
  container.appendChild(row);
  row.querySelector('.remove-row').addEventListener('click', () => { row.remove(); renderResumePreview(); });
  row.querySelectorAll('input, textarea').forEach(el => el.addEventListener('input', renderResumePreview));
}

function addEduRow(data = {}) {
  const container = document.getElementById('cv-edu-list');
  const row = document.createElement('div');
  row.className = 'dyn-row';
  row.innerHTML = `
    <button class="remove-row" type="button" aria-label="Remove education">✕</button>
    <div class="row">
      <div class="field"><label>School</label><input type="text" class="cv-edu-school" value="${escapeHtml(data.school || '')}" placeholder="State University" /></div>
      <div class="field"><label>Degree</label><input type="text" class="cv-edu-degree" value="${escapeHtml(data.degree || '')}" placeholder="B.Tech, Computer Science" /></div>
      <div class="field"><label>Year</label><input type="text" class="cv-edu-year" value="${escapeHtml(data.year || '')}" placeholder="2024" /></div>
    </div>
  `;
  container.appendChild(row);
  row.querySelector('.remove-row').addEventListener('click', () => { row.remove(); renderResumePreview(); });
  row.querySelectorAll('input').forEach(el => el.addEventListener('input', renderResumePreview));
}

function renderResumePreview() {
  const name = document.getElementById('cv-name').value.trim() || 'Your Name';
  const title = document.getElementById('cv-title').value.trim();
  const email = document.getElementById('cv-email').value.trim();
  const phone = document.getElementById('cv-phone').value.trim();
  const location = document.getElementById('cv-location').value.trim();
  const links = document.getElementById('cv-links').value.trim();
  const summary = document.getElementById('cv-summary').value.trim();
  const skills = document.getElementById('cv-skills').value.split(',').map(s => s.trim()).filter(Boolean);
  const metaParts = [email, phone, location, links].filter(Boolean);

  let html = `<h3>${escapeHtml(name)}</h3>`;
  if (title) html += `<div class="role">${escapeHtml(title)}</div>`;
  if (metaParts.length) html += `<div class="meta">${metaParts.map(escapeHtml).join(' · ')}</div>`;
  if (summary) html += `<section><h4>Summary</h4><p>${escapeHtml(summary)}</p></section>`;

  const expRows = Array.from(document.querySelectorAll('#cv-exp-list .dyn-row'));
  const expHtmlParts = [];
  expRows.forEach(row => {
    const company = row.querySelector('.cv-exp-company').value.trim();
    const role = row.querySelector('.cv-exp-role').value.trim();
    const duration = row.querySelector('.cv-exp-duration').value.trim();
    const bullets = row.querySelector('.cv-exp-bullets').value.split('\n').map(b => b.trim()).filter(Boolean);
    if (!company && !role && !duration && bullets.length === 0) return;
    let part = `<div style="margin-bottom:0.7rem;"><strong>${escapeHtml(role || 'Role')}</strong>${company ? ' — ' + escapeHtml(company) : ''}`;
    if (duration) part += `<span style="float:right; color:#6B7480; font-size:0.82rem;">${escapeHtml(duration)}</span>`;
    part += '</div>';
    if (bullets.length) {
      part += '<ul style="margin:0.2rem 0 0; padding-left:1.2rem;">';
      bullets.forEach(b => { part += `<li style="font-size:0.88rem; margin-bottom:0.2rem;">${escapeHtml(b)}</li>`; });
      part += '</ul>';
    }
    expHtmlParts.push(part);
  });
  if (expHtmlParts.length) html += `<section><h4>Experience</h4>${expHtmlParts.join('')}</section>`;

  const eduRows = Array.from(document.querySelectorAll('#cv-edu-list .dyn-row'));
  const eduHtmlParts = [];
  eduRows.forEach(row => {
    const school = row.querySelector('.cv-edu-school').value.trim();
    const degree = row.querySelector('.cv-edu-degree').value.trim();
    const year = row.querySelector('.cv-edu-year').value.trim();
    if (!school && !degree && !year) return;
    let part = `<div style="margin-bottom:0.4rem;"><strong>${escapeHtml(degree || 'Degree')}</strong>${school ? ' — ' + escapeHtml(school) : ''}`;
    if (year) part += `<span style="float:right; color:#6B7480; font-size:0.82rem;">${escapeHtml(year)}</span>`;
    part += '</div>';
    eduHtmlParts.push(part);
  });
  if (eduHtmlParts.length) html += `<section><h4>Education</h4>${eduHtmlParts.join('')}</section>`;

  if (skills.length) {
    html += `<section><h4>Skills</h4>${skills.map(s => `<span class="skill-tag">${escapeHtml(s)}</span>`).join('')}</section>`;
  }

  document.getElementById('cv-preview').innerHTML = html;
}

function printResume() {
  renderResumePreview();
  const printArea = document.getElementById('print-area');
  printArea.innerHTML = document.getElementById('cv-preview').innerHTML;
  window.print();
}

/* ================= Barcode Generator ================= */
function generateBarcode() {
  const errEl = document.getElementById('barcode-error');
  showError(errEl, '');
  const downloadRow = document.getElementById('barcode-download-row');
  downloadRow.style.display = 'none';

  const value = document.getElementById('barcode-text').value.trim();
  const format = document.getElementById('barcode-format').value;
  const svg = document.getElementById('barcode-svg');
  svg.innerHTML = '';

  if (!value) {
    showError(errEl, 'Enter a value to encode.');
    return;
  }
  if (typeof window.JsBarcode === 'undefined') {
    showError(errEl, 'The barcode engine failed to load. Check your internet connection and reload the page.');
    return;
  }

  try {
    window.JsBarcode(svg, value, {
      format: format,
      lineColor: '#1B2430',
      width: 2,
      height: 90,
      displayValue: true,
      fontSize: 16,
      margin: 10
    });

    // build a PNG download from the rendered SVG
    const svgData = new XMLSerializer().serializeToString(svg);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width || svg.width.baseVal.value;
      canvas.height = img.height || svg.height.baseVal.value;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      const downloadLink = document.getElementById('barcode-download');
      downloadLink.href = canvas.toDataURL('image/png');
      downloadRow.style.display = 'flex';
    };
    img.src = url;
  } catch (e) {
    showError(errEl, 'Could not generate a barcode for that value — check it matches the chosen format (e.g. EAN-13 needs exactly 13 digits).');
  }
}

/* ================= init ================= */
function initMediaTools() {
  // image compressor
  const imgQuality = document.getElementById('img-quality');
  imgQuality.addEventListener('input', () => {
    document.getElementById('img-quality-display').textContent = imgQuality.value;
  });
  document.getElementById('img-input').addEventListener('change', handleImageSelect);
  document.getElementById('img-compress').addEventListener('click', compressImage);

  // pdf merger
  document.getElementById('pdf-input').addEventListener('change', handlePdfSelect);
  document.getElementById('pdf-file-list').addEventListener('click', handlePdfListClick);
  document.getElementById('pdf-merge').addEventListener('click', mergePdfs);

  // qr generator
  document.getElementById('qr-generate').addEventListener('click', generateQR);

  // barcode generator
  document.getElementById('barcode-generate').addEventListener('click', generateBarcode);
  generateBarcode();

  // color palette
  document.getElementById('hex-from-base').addEventListener('click', generateFromBase);
  document.getElementById('hex-random').addEventListener('click', generateRandomPalette);
  generateFromBase();

  // resume builder
  ['cv-name', 'cv-title', 'cv-email', 'cv-phone', 'cv-location', 'cv-links', 'cv-summary', 'cv-skills'].forEach(id => {
    document.getElementById(id).addEventListener('input', renderResumePreview);
  });
  document.getElementById('cv-add-exp').addEventListener('click', () => addExpRow());
  document.getElementById('cv-add-edu').addEventListener('click', () => addEduRow());
  addExpRow();
  addEduRow();
  document.getElementById('cv-print').addEventListener('click', printResume);
  renderResumePreview();
}
