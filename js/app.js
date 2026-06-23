// ===========================================================
// app.js — navigation/router between tool panels + module init
// ===========================================================


const navItems = Array.from(document.querySelectorAll('.nav-item'));
const panels = Array.from(document.querySelectorAll('.tool-panel'));
const mobileNavToggle = document.getElementById('mobileNavToggle');
const mobileNavCurrent = document.getElementById('mobileNavCurrent');
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const sidebarClose = document.getElementById('sidebarClose');

function openDrawer() {
  if (sidebar) sidebar.classList.add('open');
  if (sidebarOverlay) sidebarOverlay.classList.add('open');
  if (mobileNavToggle) mobileNavToggle.setAttribute('aria-expanded', 'true');
  document.body.style.overflow = 'hidden';
}

function closeDrawer() {
  if (sidebar) sidebar.classList.remove('open');
  if (sidebarOverlay) sidebarOverlay.classList.remove('open');
  if (mobileNavToggle) mobileNavToggle.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
}

function showTool(toolId) {
  let found = false;
  panels.forEach(p => {
    const match = p.dataset.tool === toolId;
    p.classList.toggle('active', match);
    if (match) found = true;
  });
  if (!found) {
    showTool(panels[0].dataset.tool);
    return;
  }

  navItems.forEach(n => {
    const match = n.dataset.tool === toolId;
    n.classList.toggle('active', match);
    if (match && mobileNavCurrent) {
      mobileNavCurrent.textContent = n.textContent.replace(/^\s*\S+\s*/, '').trim();
    }
  });

  closeDrawer();
}

navItems.forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    const toolId = item.dataset.tool;
    history.pushState(null, '', '#' + toolId);
    showTool(toolId);
  });
});

window.addEventListener('popstate', () => {
  const id = location.hash.replace('#', '') || panels[0].dataset.tool;
  showTool(id);
});

if (mobileNavToggle) {
  mobileNavToggle.addEventListener('click', () => {
    const isOpen = sidebar.classList.contains('open');
    if (isOpen) closeDrawer(); else openDrawer();
  });
}
if (sidebarOverlay) sidebarOverlay.addEventListener('click', closeDrawer);
if (sidebarClose) sidebarClose.addEventListener('click', closeDrawer);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeDrawer();
});

// initial route, supports deep-linking via #tool-id
const initialId = location.hash.replace('#', '') || panels[0].dataset.tool;
showTool(initialId);

// boot every tool module
initFinanceTools();
initConverterTools();
initTimeTools();
initTextTools();
initMediaTools();
