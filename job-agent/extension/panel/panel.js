// ============================================================
// JOB AGENT — RIGHT PANEL LOGIC
// ============================================================

const BACKEND = 'http://localhost:8000';
let detectedFields = [];
let filledAnswers = {};
let panelWidth = 380;
let isResizing = false;

// Ensure init runs
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initUI);
} else {
    initUI();
}

function initUI() {
    setupResizeHandle();
    setupTriggerMode();
    detectPlatform();
    checkBackendStatus();
    setupEventListeners();

    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(['triggerMode', 'panelWidth'], (data) => {
            const mode = data.triggerMode || 'manual';
            const modeSelect = document.getElementById('ja-trigger-mode');
            if (modeSelect) modeSelect.value = mode;
            if (data.panelWidth) setPanelWidth(data.panelWidth);
            if (mode === 'smart' && isJobApplicationPage()) openPanel();
        });
    }
}

// ── PANEL OPEN/CLOSE ────────────────────────────────────────
function openPanel() {
  const panel = document.getElementById('ja-panel');
  if (!panel) return;
  panel.classList.add('ja-panel--open');
  document.body.classList.add('ja-panel-active');
  document.body.style.marginRight = panelWidth + 'px';
}

function closePanel() {
  const panel = document.getElementById('ja-panel');
  if (!panel) return;
  panel.classList.remove('ja-panel--open');
  document.body.classList.remove('ja-panel-active');
  document.body.style.marginRight = '0';
}

// ── PLATFORM DETECTION ──────────────────────────────────────
function detectPlatform() {
  const host = window.location.hostname;
  let platform = 'unknown';
  if (host.includes('linkedin')) platform = 'linkedin';
  else if (host.includes('naukri')) platform = 'naukri';
  else if (host.includes('workday') || host.includes('myworkdayjobs')) platform = 'workday';
  else if (host.includes('greenhouse')) platform = 'greenhouse';
  else if (host.includes('lever')) platform = 'lever';
  else if (host.includes('internshala')) platform = 'internshala';
  else if (host.includes('unstop')) platform = 'unstop';
  
  const badge = document.getElementById('ja-site-badge');
  if (badge) badge.textContent = platform;
  return platform;
}

// ── JOB PAGE DETECTION ──────────────────────────────────────
function isJobApplicationPage() {
  const url = window.location.href.toLowerCase();
  const jobUrlPatterns = ['/apply', '/jobs', '/careers', '/job/', 
    'workday', 'greenhouse', 'lever', 'naukri', 'linkedin.com/jobs',
    'internshala', 'unstop'];
  const urlMatch = jobUrlPatterns.some(p => url.includes(p));
  
  const textareas = document.querySelectorAll('textarea');
  const inputs = document.querySelectorAll('input[type="text"], input[type="email"]');
  const hasEnoughFields = (textareas.length + inputs.length) >= 3;
  
  return urlMatch || hasEnoughFields;
}

// ── FIELD DETECTION ─────────────────────────────────────────
function scanFields() {
  setStatus('Scanning page for form fields...');
  showSkeletons(4);

  const platform = detectPlatform();
  let fields = [];

  // Platform-specific selectors
  const selectors = {
    linkedin: '.jobs-easy-apply-modal input, .jobs-easy-apply-modal textarea, .jobs-easy-apply-modal select',
    workday: '[data-automation-id] input, [data-automation-id] textarea, [data-automation-id] select',
    default: 'input:not([type="hidden"]):not([type="submit"]):not([type="button"]), textarea, select'
  };

  const selector = selectors[platform] || selectors.default;
  const elements = document.querySelectorAll(selector);

  elements.forEach(el => {
    if (!isVisible(el)) return;
    const label = getFieldLabel(el);
    if (!label || label.length < 2) return;

    fields.push({
      label: label,
      type: el.tagName === 'TEXTAREA' ? 'textarea' : 
            el.tagName === 'SELECT' ? 'select' : el.type || 'text',
      required: el.required || el.getAttribute('aria-required') === 'true',
      element: el,
      id: `field_${Math.random().toString(36).substr(2, 9)}`
    });
  });

  detectedFields = fields;

  if (fields.length === 0) {
    setStatus('No form fields found on this page');
    clearSkeletons();
    return;
  }

  setStatus(`Found ${fields.length} fields — fetching AI answers...`);
  
  // Update badge
  chrome.runtime.sendMessage({ type: 'UPDATE_BADGE', count: fields.length });

  fetchAIAnswers(fields);
}

// ── LABEL EXTRACTION ────────────────────────────────────────
function getFieldLabel(el) {
  // 1. aria-label
  if (el.getAttribute('aria-label')) return el.getAttribute('aria-label');
  
  // 2. associated <label>
  if (el.id) {
    const label = document.querySelector(`label[for="${el.id}"]`);
    if (label) return label.innerText.trim();
  }
  
  // 3. placeholder
  if (el.placeholder && el.placeholder.length > 1) return el.placeholder;
  
  // 4. parent label
  const parentLabel = el.closest('label');
  if (parentLabel) return parentLabel.innerText.replace(el.value, '').trim();
  
  // 5. Workday: data-automation-id
  const autoId = el.getAttribute('data-automation-id');
  if (autoId) return autoId.replace(/([A-Z])/g, ' $1').trim();
  
  // 6. preceding text node / sibling
  const prev = el.previousElementSibling;
  if (prev && prev.innerText) return prev.innerText.trim();
  
  // 7. parent's first text
  const parent = el.parentElement;
  if (parent) {
    const text = Array.from(parent.childNodes)
      .filter(n => n.nodeType === 3)
      .map(n => n.textContent.trim())
      .filter(Boolean)[0];
    if (text) return text;
  }

  return null;
}

function isVisible(el) {
  const rect = el.getBoundingClientRect();
  const style = window.getComputedStyle(el);
  return rect.width > 0 && rect.height > 0 && 
         style.display !== 'none' && style.visibility !== 'hidden';
}

// ── AI ANSWER FETCHING ──────────────────────────────────────
async function fetchAIAnswers(fields) {
  try {
    const jobTitle = inferJobTitle();
    const company = inferCompany();

    const response = await fetch(`${BACKEND}/fill-form`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: fields.map(f => ({ 
          label: f.label, 
          type: f.type, 
          required: f.required 
        })),
        url: window.location.href,
        job_title: jobTitle,
        company: company
      })
    });

    if (!response.ok) throw new Error(`Backend error: ${response.status}`);
    const data = await response.json();

    filledAnswers = data.filled;
    
    // Update model badge
    const modelBadge = document.getElementById('ja-model-badge');
    if (modelBadge) {
        modelBadge.textContent = 
          data.model_used === 'gemini' ? 'Gemini Flash ⚡' : 
          data.model_used === 'deterministic' ? 'Profile Match 🎯' : 'Groq Llama 🦙';
    }

    setStatus(`✅ ${fields.length} fields ready to fill`);
    renderFieldCards(fields, data.filled);

  } catch (err) {
    if (err.message.includes('Failed to fetch')) {
      setStatus('⚠️ Backend offline — start the server');
      showBackendOfflineError();
    } else {
      setStatus(`Error: ${err.message}`);
    }
  }
}

// ── RENDER FIELD CARDS ──────────────────────────────────────
function renderFieldCards(fields, answers) {
  const container = document.getElementById('ja-fields-container');
  if (!container) return;
  container.innerHTML = '';

  fields.forEach(field => {
    const answer = answers[field.label] || '';
    const isLong = answer.length > 80;
    const card = document.createElement('div');
    card.className = 'ja-field-card';
    card.dataset.fieldId = field.id;

    card.innerHTML = `
      <div class="ja-field-label">
        <span>${field.label}${field.required ? ' *' : ''}</span>
        <span class="ja-field-type-badge">${field.type}</span>
      </div>
      <div class="ja-field-value ${isLong ? 'ja-long' : 'ja-short'}" 
           id="val_${field.id}">${answer || '<span style="opacity:0.4">No answer generated</span>'}</div>
      <div class="ja-field-actions">
        <button class="ja-action-btn ja-fill-one" data-action="fill-one" data-id="${field.id}">Fill</button>
        <button class="ja-action-btn" data-action="edit" data-id="${field.id}">Edit</button>
        ${isLong ? `<button class="ja-action-btn" data-action="expand" data-id="${field.id}">Expand</button>` : ''}
        <button class="ja-action-btn" data-action="redo" data-id="${field.id}" data-label="${field.label}">🔄 Redo</button>
      </div>
    `;

    container.appendChild(card);
  });
}

// Use event delegation for dynamic buttons
document.addEventListener('click', (e) => {
    const btn = e.target.closest('.ja-action-btn');
    if (!btn) return;
    
    const action = btn.dataset.action;
    const id = btn.dataset.id;
    const label = btn.dataset.label;
    
    if (action === 'fill-one') fillSingleField(id);
    if (action === 'edit') editField(id);
    if (action === 'expand') toggleExpand(id);
    if (action === 'redo') regenerateField(id, label);
});

// ── FILL FUNCTIONS ──────────────────────────────────────────
async function fillAllFields() {
  setStatus('Filling all fields...');
  let filled = 0;

  for (const field of detectedFields) {
    const answer = filledAnswers[field.label];
    if (!answer) continue;
    await fillElement(field.element, answer);
    markFieldFilled(field.id);
    filled++;
    await sleep(150);
  }

  setStatus(`✅ Filled ${filled}/${detectedFields.length} fields`);
}

async function fillSingleField(fieldId) {
  const field = detectedFields.find(f => f.id === fieldId);
  if (!field) return;
  const answer = filledAnswers[field.label];
  if (!answer) return;
  await fillElement(field.element, answer);
  markFieldFilled(fieldId);
}

async function fillElement(el, value) {
  el.focus();
  el.click();

  // Handle React controlled inputs (LinkedIn, Workday)
  const nativeSetter = Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(el), 'value'
  )?.set;

  if (nativeSetter) {
    nativeSetter.call(el, '');
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(50);
    nativeSetter.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  } else {
    el.value = '';
    for (const char of value) {
      el.value += char;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      await sleep(Math.random() * 40 + 20);
    }
  }

  el.dispatchEvent(new Event('blur', { bubbles: true }));
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function markFieldFilled(fieldId) {
  const card = document.querySelector(`[data-field-id="${fieldId}"]`);
  if (card) card.classList.add('ja-field--filled');
}

// ── EDIT / REGENERATE ───────────────────────────────────────
function editField(fieldId) {
  const valEl = document.getElementById(`val_${fieldId}`);
  const field = detectedFields.find(f => f.id === fieldId);
  if (!field) return;
  const currentVal = filledAnswers[field.label] || '';
  
  const textarea = document.createElement('textarea');
  textarea.className = 'ja-field-edit';
  textarea.value = currentVal;
  textarea.onblur = () => {
    filledAnswers[field.label] = textarea.value;
    valEl.textContent = textarea.value;
    textarea.replaceWith(valEl);
  };

  valEl.replaceWith(textarea);
  textarea.focus();
}

async function regenerateField(fieldId, label) {
  const valEl = document.getElementById(`val_${fieldId}`);
  if (!valEl) return;
  valEl.innerHTML = '<div class="ja-skeleton"></div><div class="ja-skeleton" style="width:70%"></div>';

  try {
    const response = await fetch(`${BACKEND}/fill-form`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: [{ label, type: 'textarea', required: true }],
        url: window.location.href,
        job_title: inferJobTitle(),
        company: inferCompany()
      })
    });
    const data = await response.json();
    const newAnswer = data.filled[label] || '';
    filledAnswers[label] = newAnswer;
    valEl.textContent = newAnswer;
  } catch (err) {
    valEl.textContent = 'Error regenerating — try again';
  }
}

// ── HELPERS ─────────────────────────────────────────────────
function inferJobTitle() {
  const selectors = ['h1', '.job-title', '[data-automation-id="jobPostingHeader"]',
    '.jobs-unified-top-card__job-title', 'title'];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el?.innerText) return el.innerText.trim().split('\n')[0].substring(0, 80);
  }
  return document.title.substring(0, 80);
}

function inferCompany() {
  const selectors = ['.company-name', '[data-automation-id="organisationName"]',
    '.jobs-unified-top-card__company-name', '.topcard__org-name-link'];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el?.innerText) return el.innerText.trim().substring(0, 60);
  }
  return window.location.hostname.replace('www.', '').split('.')[0];
}

function toggleExpand(fieldId) {
  document.getElementById(`val_${fieldId}`)?.classList.toggle('ja-expanded');
}

function setStatus(text) {
  const el = document.getElementById('ja-status-text');
  if (el) el.textContent = text;
}

function showSkeletons(count) {
  const container = document.getElementById('ja-fields-container');
  if (!container) return;
  container.innerHTML = Array(count).fill(`
    <div class="ja-field-card">
      <div class="ja-skeleton" style="width:40%;height:10px;margin-bottom:8px"></div>
      <div class="ja-skeleton"></div>
      <div class="ja-skeleton" style="width:80%"></div>
    </div>
  `).join('');
}

function clearSkeletons() {
  const container = document.getElementById('ja-fields-container');
  if (container) {
    container.innerHTML = '<div style="color:var(--ja-text-muted);text-align:center;padding:24px;font-size:12px">No fields detected on this page</div>';
  }
}

function showBackendOfflineError() {
  const container = document.getElementById('ja-fields-container');
  if (container) {
    container.innerHTML = `
      <div style="color:#f87171;text-align:center;padding:24px;font-size:12px;line-height:1.8">
        ⚠️ Backend server is offline<br>
        <span style="color:var(--ja-text-muted)">
          Run start.bat to start the server<br>
          then click 🔍 Scan again
        </span>
      </div>
    `;
  }
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ── RESIZE HANDLE ───────────────────────────────────────────
function setupResizeHandle() {
  const handle = document.getElementById('ja-resize-handle');
  if (!handle) return;
  handle.addEventListener('mousedown', (e) => {
    isResizing = true;
    document.addEventListener('mousemove', onResize);
    document.addEventListener('mouseup', stopResize);
    e.preventDefault();
  });
}

function onResize(e) {
  if (!isResizing) return;
  const newWidth = window.innerWidth - e.clientX;
  if (newWidth < 280 || newWidth > 600) return;
  setPanelWidth(newWidth);
}

function stopResize() {
  isResizing = false;
  document.removeEventListener('mousemove', onResize);
  document.removeEventListener('mouseup', stopResize);
  chrome.storage.local.set({ panelWidth });
}

function setPanelWidth(width) {
  panelWidth = width;
  document.documentElement.style.setProperty('--ja-width', width + 'px');
  if (document.body.classList.contains('ja-panel-active')) {
      document.body.style.marginRight = width + 'px';
  }
}

// ── TRIGGER MODE ────────────────────────────────────────────
function setupTriggerMode() {
  const modeSelect = document.getElementById('ja-trigger-mode');
  if (modeSelect) {
    modeSelect.addEventListener('change', (e) => {
      chrome.storage.local.set({ triggerMode: e.target.value });
    });
  }
}

// ── BACKEND STATUS ──────────────────────────────────────────
async function checkBackendStatus() {
  try {
    const res = await fetch(`${BACKEND}/health`);
    const data = await res.json();
    if (data.status === 'ok') {
      setStatus('Backend connected ✅ — click Scan to begin');
    }
  } catch {
    setStatus('⚠️ Backend offline — run start.bat');
  }
}

// ── EVENT LISTENERS ─────────────────────────────────────────
function setupEventListeners() {
    const scanBtn = document.getElementById('ja-scan-btn');
    if (scanBtn) scanBtn.addEventListener('click', scanFields);

    const fillBtn = document.getElementById('ja-fill-all');
    if (fillBtn) fillBtn.addEventListener('click', fillAllFields);

    const closeBtn = document.getElementById('ja-close');
    if (closeBtn) closeBtn.addEventListener('click', closePanel);

    const minimizeBtn = document.getElementById('ja-minimize');
    if (minimizeBtn) minimizeBtn.addEventListener('click', () => {
        document.getElementById('ja-panel')?.classList.toggle('ja-panel--minimized');
    });

    const saveBtn = document.getElementById('ja-save-app');
    if (saveBtn) saveBtn.addEventListener('click', saveApplication);

    const previewBtn = document.getElementById('ja-preview');
    if (previewBtn) previewBtn.addEventListener('click', () => {
        setStatus('Review answers above, then click Fill All');
        const container = document.getElementById('ja-fields-container');
        if (container) container.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

// ── SAVE APPLICATION ────────────────────────────────────────
async function saveApplication() {
  try {
    const res = await fetch(`${BACKEND}/apply/save`, { 
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        company: inferCompany(),
        job_title: inferJobTitle(),
        url: window.location.href,
        status: 'applied',
        applied_date: new Date().toISOString()
      })
    });
    if (!res.ok) throw new Error();
    setStatus('✅ Application saved to tracker');
  } catch {
    setStatus('Could not save — is backend running?');
  }
}

// ── LINKEDIN MULTI-STEP OBSERVER ────────────────────────────
function setupLinkedInObserver() {
  const modal = document.querySelector('.jobs-easy-apply-modal');
  if (!modal) return;
  
  const observer = new MutationObserver(() => {
    clearTimeout(window.ja_rescanTimer);
    window.ja_rescanTimer = setTimeout(() => {
      setStatus('New step detected — rescanning...');
      scanFields();
    }, 400);
  });

  observer.observe(modal, { childList: true, subtree: true });
}

// ── MESSAGE LISTENER (from Popup) ───────────────────────────
chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'TOGGLE_PANEL') {
        const panel = document.getElementById('ja-panel');
        if (panel?.classList.contains('ja-panel--open')) {
            closePanel();
        } else {
            openPanel();
        }
    }
    if (msg.type === 'SCAN_AND_FILL') {
        openPanel();
        scanFields();
    }
});

// Run LinkedIn observer if on LinkedIn
if (window.location.hostname.includes('linkedin')) {
    const checkModal = setInterval(() => {
        if (document.querySelector('.jobs-easy-apply-modal')) {
            setupLinkedInObserver();
            clearInterval(checkModal);
        }
    }, 1000);
}
