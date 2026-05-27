const BACKEND = 'http://localhost:8000';
const PANEL_ID = 'ja-agent-panel';
let detectedFields = [];
let aiAnswers = {};

// ═══════════════════════════════════════════════════════
// LAYER 1 — SCOPE DETECTION
// Find the right container to search inside
// ═══════════════════════════════════════════════════════
function getFormScope() {
  const SCOPE_SELECTORS = [
    // LinkedIn
    '.jobs-easy-apply-modal',
    '.artdeco-modal__content',
    '[data-test-modal-id="easy-apply-modal"]',
    
    // Greenhouse
    '#application_form',
    '#app_body form',
    '.application--page',
    
    // Lever
    '#application-form',
    '.application-form',
    '[data-qa="application-form"]',
    
    // Workday
    '[data-automation-id="applicationForm"]',
    '.css-1q2dra3',
    '[aria-label="Apply"]',
    
    // TurboHire / Mynextturbohire
    '.application-container',
    '#turbo-hire-form',
    '[class*="application"][class*="form"]',
    '[class*="apply"][class*="container"]',
    
    // Kula
    '[class*="kula"][class*="form"]',
    '.kula-application',
    
    // Darwinbox
    '#darwinbox-apply',
    '[class*="darwinbox"]',
    '.recruit-apply-form',
    
    // Generic career pages
    'form[action*="apply"]',
    'form[action*="career"]',
    'form[action*="job"]',
    'form[id*="apply"]',
    'form[id*="application"]',
    'form[class*="apply"]',
    'form[class*="application"]',
    '#apply-form',
    '#job-application',
    '.job-application',
    '.apply-form',
    '[data-form="application"]',
    
    // Last resort: any form on page
    'form',
    'main',
  ];

  for (const selector of SCOPE_SELECTORS) {
    const el = document.querySelector(selector);
    if (el && el.querySelectorAll('input, textarea, select').length > 0) {
      console.log('[JobAgent] Scope found:', selector);
      return el;
    }
  }

  console.log('[JobAgent] Using document as scope');
  return document;
}

// ═══════════════════════════════════════════════════════
// LAYER 2 — LABEL EXTRACTION (8 strategies)
// ═══════════════════════════════════════════════════════
function extractLabel(el) {
  const strategies = [
    // S1: aria-label (most explicit)
    () => el.getAttribute('aria-label'),

    // S2: aria-labelledby (points to another element)
    () => {
      const ids = el.getAttribute('aria-labelledby');
      if (!ids) return null;
      return ids.split(' ')
        .map(id => document.getElementById(id)?.innerText?.trim())
        .filter(Boolean).join(' ');
    },

    // S3: <label for="id"> — works even if label is after input
    () => {
      if (!el.id) return null;
      const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (!label) return null;
      const clone = label.cloneNode(true);
      clone.querySelectorAll('input,select,textarea,span.required,abbr').forEach(e => e.remove());
      return clone.innerText.trim();
    },

    // S4: wrapping <label>
    () => {
      const label = el.closest('label');
      if (!label) return null;
      const clone = label.cloneNode(true);
      clone.querySelectorAll('input,select,textarea').forEach(e => e.remove());
      return clone.innerText.trim();
    },

    // S5: sibling label (before OR after — handles LinkedIn)
    () => {
      const parent = el.parentElement;
      if (!parent) return null;
      const label = parent.querySelector('label');
      if (label && label !== el) {
        const clone = label.cloneNode(true);
        clone.querySelectorAll('input,select,textarea').forEach(e => e.remove());
        return clone.innerText.trim();
      }
      return null;
    },

    // S6: walk up DOM up to 5 levels looking for label/legend/heading
    () => {
      let node = el.parentElement;
      for (let i = 0; i < 5; i++) {
        if (!node) break;
        // Check for label
        const lbl = node.querySelector(
          ':scope > label, :scope > legend, :scope > .label, ' +
          ':scope > [class*="label"], :scope > [class*="Label"], ' +
          ':scope > [class*="field-name"], :scope > [class*="fieldName"], ' +
          ':scope > [class*="input-label"], :scope > p'
        );
        if (lbl && lbl !== el && !lbl.contains(el)) {
          const text = lbl.innerText.trim();
          if (text && text.length < 80) return text;
        }
        node = node.parentElement;
      }
      return null;
    },

    // S7: data attributes
    () => el.getAttribute('data-field-label') 
        || el.getAttribute('data-label')
        || el.getAttribute('data-name')
        || el.getAttribute('data-field'),

    // S8: placeholder or name as absolute last resort
    () => {
      if (el.placeholder && el.placeholder.length > 1 && el.placeholder.length < 60)
        return el.placeholder;
      if (el.name && el.name.length > 1 && !el.name.includes('urn') && !el.name.includes('token')) {
        return el.name
          .replace(/[-_]/g, ' ')
          .replace(/([A-Z])/g, ' $1')
          .trim();
      }
      return null;
    }
  ];

  for (const strategy of strategies) {
    try {
      const result = strategy();
      if (result && result.trim().length > 1) {
        return cleanLabel(result.trim());
      }
    } catch(e) {}
  }
  return null;
}

// ═══════════════════════════════════════════════════════
// LAYER 3 — LABEL CLEANING
// ═══════════════════════════════════════════════════════
function cleanLabel(label) {
  return label
    .replace(/\*+$/, '')           // trailing asterisks
    .replace(/\(required\)/gi, '') // "(required)"
    .replace(/\(optional\)/gi, '') // "(optional)"  
    .replace(/^\s*[-:]\s*/, '')    // leading dash/colon
    .replace(/\s*[-:]\s*$/, '')    // trailing dash/colon
    .replace(/\s+/g, ' ')          // multiple spaces
    .trim();
}

// ═══════════════════════════════════════════════════════
// LAYER 4 — NOISE FILTERING
// ═══════════════════════════════════════════════════════
const NOISE_LABELS = new Set([
  'search', 'filter', 'sort by', 'subscribe', 'newsletter',
  'cookie', 'accept', 'agree', 'captcha', 'recaptcha',
  'sign in', 'login', 'username', 'password', 'confirm password',
  'promo code', 'coupon', 'referral code'
]);

const NOISE_SELECTORS = [
  '.search-global-typeahead',
  'header', 'nav', 'footer',
  '.cookie-banner', '.cookie-consent',
  '[role="banner"]', '[role="navigation"]',
  '.navbar', '.nav-bar', '.top-bar',
  '#onetrust-banner-sdk'
];

function isNoise(el, label) {
  // Check if inside noise container
  for (const sel of NOISE_SELECTORS) {
    if (el.closest(sel)) return true;
  }
  
  // Check label against noise list
  if (label) {
    const lower = label.toLowerCase();
    for (const noise of NOISE_LABELS) {
      if (lower === noise || lower.startsWith(noise + ' ')) return true;
    }
  }

  // Skip search inputs by type/name/id
  const name = (el.name || el.id || '').toLowerCase();
  if (['q', 'query', 's', 'search'].includes(name)) return true;
  if (el.type === 'search') return true;
  if (el.getAttribute('role') === 'searchbox') return true;

  return false;
}

function isVisible(el) {
  const rect = el.getBoundingClientRect();
  const style = window.getComputedStyle(el);
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    style.display !== 'none' &&
    style.visibility !== 'hidden' &&
    style.opacity !== '0' &&
    !el.hidden
  );
}

function isRequired(el) {
  return (
    el.required ||
    el.getAttribute('aria-required') === 'true' ||
    el.getAttribute('data-required') === 'true' ||
    !!el.closest('[required]') ||
    !!el.closest('.required-field') ||
    !!document.querySelector(`label[for="${el.id}"] .required`) ||
    !!document.querySelector(`label[for="${el.id}"] abbr[title="required"]`)
  );
}

// ═══════════════════════════════════════════════════════
// LAYER 5 — MAIN SCANNER
// ═══════════════════════════════════════════════════════
function scanFields() {
  const scope = getFormScope();
  const fields = [];
  const seenLabels = new Set();
  const seenElements = new WeakSet();

  const SKIP_INPUT_TYPES = new Set([
    'hidden', 'submit', 'button', 'reset',
    'image', 'file', 'checkbox', 'radio', 'search'
  ]);

  // Collect all candidates
  const candidates = Array.from(scope.querySelectorAll(
    'input, textarea, select, ' +
    '[role="textbox"], [role="combobox"], [role="spinbutton"], ' +
    '[contenteditable="true"]'
  ));

  // Also check shadow DOM (Workday uses this)
  document.querySelectorAll('*').forEach(el => {
    if (el.shadowRoot) {
      const shadowInputs = el.shadowRoot.querySelectorAll('input, textarea, select');
      candidates.push(...shadowInputs);
    }
  });

  candidates.forEach(el => {
    if (seenElements.has(el)) return;
    seenElements.add(el);

    if (SKIP_INPUT_TYPES.has(el.type)) return;
    if (!isVisible(el)) return;

    const label = extractLabel(el);
    if (!label || label.length < 2 || label.length > 80) return;
    if (isNoise(el, label)) return;

    // Deduplicate by normalized label
    const key = label.toLowerCase().replace(/\s+/g, '').substring(0, 30);
    if (seenLabels.has(key)) return;
    seenLabels.add(key);

    // Determine field type
    let type = 'text';
    if (el.tagName === 'TEXTAREA') type = 'textarea';
    else if (el.tagName === 'SELECT') type = 'select';
    else if (el.getAttribute('role') === 'combobox') type = 'select';
    else if (el.type === 'tel') type = 'phone';
    else if (el.type === 'email') type = 'email';
    else if (el.type === 'number') type = 'number';
    else if (el.type === 'date') type = 'date';
    else if (el.type === 'url') type = 'url';
    else type = el.type || 'text';

    fields.push({
      label,
      type,
      required: isRequired(el),
      element: el
    });
  });

  console.log('[JobAgent] Fields detected:', fields.map(f => `${f.label} (${f.type})`));
  return fields;
}

// ═══════════════════════════════════════════════════════
// FILL ENGINE — handles React, standard, select
// ═══════════════════════════════════════════════════════
async function fillElement(el, value) {
  if (!value || !el) return;
  try {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    await sleep(80);
    el.focus();
    el.click();
    await sleep(50);

    // SELECT elements
    if (el.tagName === 'SELECT') {
      const opts = Array.from(el.options);
      const match = opts.find(o =>
        o.text.toLowerCase() === value.toLowerCase()
      ) || opts.find(o =>
        o.text.toLowerCase().includes(value.toLowerCase()) ||
        value.toLowerCase().includes(o.text.toLowerCase())
      );
      if (match) {
        el.value = match.value;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      return;
    }

    // React controlled inputs — must use native setter
    const proto = el.tagName === 'TEXTAREA'
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
    const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;

    if (nativeSetter) {
      nativeSetter.call(el, '');
      el.dispatchEvent(new Event('input', { bubbles: true }));
      await sleep(30);
      nativeSetter.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      el.value = '';
      for (const char of value) {
        el.value += char;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        await sleep(15);
      }
    }

    el.dispatchEvent(new Event('blur', { bubbles: true }));
    await sleep(50);
  } catch(e) {
    console.log('[JobAgent] Fill error on field:', e);
  }
}

// ═══════════════════════════════════════════════════════
// PANEL UI
// ═══════════════════════════════════════════════════════

function injectPanel() {
  if (document.getElementById('ja-agent-panel')) return;
  const panel = document.createElement('div');
  panel.id = 'ja-agent-panel';
  panel.style.cssText = `
    position:fixed;top:0;right:-420px;width:400px;height:100vh;
    background:#1e1e2e;border-left:2px solid #7c6af7;
    z-index:2147483647;font-family:system-ui,sans-serif;font-size:14px;
    color:#e2e8f0;display:flex;flex-direction:column;
    transition:right 0.3s ease;box-shadow:-4px 0 20px rgba(0,0,0,0.5);
    overflow:hidden;
  `;
  panel.innerHTML = `
    <div style="background:#2a2a3e;padding:12px 16px;border-bottom:1px solid #3a3a5c;display:flex;justify-content:space-between;align-items:center;flex-shrink:0">
      <div style="display:flex;align-items:center;gap:8px">
        <span style="color:#7c6af7;font-weight:800;font-size:16px">Job Agent</span>
        <span id="ja-platform" style="background:#3a3a5c;color:#94a3b8;padding:2px 8px;border-radius:4px;font-size:11px"></span>
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <span id="ja-model" style="color:#7c6af7;font-size:11px">Ready</span>
        <button id="ja-close-btn" style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:20px;line-height:1;padding:0">x</button>
      </div>
    </div>
    <div style="padding:10px 16px;background:#252535;border-bottom:1px solid #3a3a5c;flex-shrink:0">
      <div id="ja-status" style="color:#94a3b8;font-size:12px;margin-bottom:8px">Click Scan to detect form fields</div>
      <button id="ja-scan-btn" style="width:100%;background:#7c6af7;color:white;border:none;padding:8px;border-radius:6px;cursor:pointer;font-weight:600;font-size:13px">Scan Page for Fields</button>
      <button id="ja-rescan-btn" style="width:100%;background:none;border:1px solid #3a3a5c;color:#94a3b8;padding:6px;border-radius:6px;cursor:pointer;font-size:12px;margin-top:6px;display:none">Rescan (next step)</button>
    </div>
    <div id="ja-fields" style="flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:10px">
      <div style="color:#94a3b8;text-align:center;padding:32px 16px;font-size:13px">No fields detected yet. Click Scan to begin.</div>
    </div>
    <div style="padding:12px 16px;border-top:1px solid #3a3a5c;background:#2a2a3e;display:flex;flex-direction:column;gap:8px;flex-shrink:0">
      <button id="ja-fill-btn" style="background:#4ade80;color:#0f0f1a;border:none;padding:10px;border-radius:6px;cursor:pointer;font-weight:700;font-size:13px;display:none">Fill All Fields</button>
      <button id="ja-save-btn" style="background:none;border:1px solid #3a3a5c;color:#94a3b8;padding:8px;border-radius:6px;cursor:pointer;font-size:12px">Save This Application</button>
      <div style="display:flex;align-items:center;gap:8px">
        <span style="font-size:11px;color:#94a3b8">Mode:</span>
        <select id="ja-mode-select" style="flex:1;background:#252535;border:1px solid #3a3a5c;color:#e2e8f0;padding:4px 8px;border-radius:4px;font-size:11px">
          <option value="manual">Manual</option>
          <option value="smart">Smart (auto-open)</option>
          <option value="passive">Passive (badge only)</option>
        </select>
      </div>
    </div>
  `;
  document.body.appendChild(panel);
  setupPanelEvents(panel);
  detectPlatformBadge();
  setTimeout(() => {
    panel.style.right = '0px';
    document.body.style.marginRight = '400px';
    document.body.style.transition = 'margin-right 0.3s ease';
  }, 100);
}

function detectPlatformBadge() {
  const host = window.location.hostname;
  let p = 'unknown';
  if (host.includes('linkedin')) p = 'LinkedIn';
  else if (host.includes('naukri')) p = 'Naukri';
  else if (host.includes('workday') || host.includes('myworkday')) p = 'Workday';
  else if (host.includes('greenhouse')) p = 'Greenhouse';
  else if (host.includes('lever')) p = 'Lever';
  else if (host.includes('internshala')) p = 'Internshala';
  else if (host.includes('turbohire') || host.includes('mynextturbohire')) p = 'TurboHire';
  else if (host.includes('darwinbox')) p = 'Darwinbox';
  else if (host.includes('kula')) p = 'Kula';
  const badge = document.getElementById('ja-platform');
  if (badge) badge.textContent = p;
}

function setupPanelEvents(panel) {
  document.getElementById('ja-close-btn').onclick = () => {
    panel.style.right = '-420px';
    document.body.style.marginRight = '0px';
  };
  document.getElementById('ja-scan-btn').onclick = scanAndFetch;
  document.getElementById('ja-rescan-btn').onclick = scanAndFetch;
  document.getElementById('ja-fill-btn').onclick = fillAllFields;
  document.getElementById('ja-save-btn').onclick = saveApplication;
  const modeSelect = document.getElementById('ja-mode-select');
  try {
    if (chrome && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(['triggerMode'], (data) => {
        if (data.triggerMode) modeSelect.value = data.triggerMode;
      });
      modeSelect.onchange = (e) => {
        chrome.storage.local.set({ triggerMode: e.target.value });
      };
    }
  } catch(e) {}
}

async function scanAndFetch() {
  setStatus('Scanning page...');
  detectedFields = scanFields();
  if (detectedFields.length === 0) {
    setStatus('No fields found. Open the application form first.');
    return;
  }
  setStatus(`Found ${detectedFields.length} fields. Getting AI answers...`);
  showSkeletons(detectedFields.length);
  try {
    const res = await fetch(`${BACKEND}/fill-form`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: detectedFields.map(f => ({ label: f.label, type: f.type, required: f.required })),
        url: window.location.href,
        job_title: getJobTitle(),
        company: getCompany()
      })
    });
    if (!res.ok) throw new Error(`Backend error ${res.status}`);
    const data = await res.json();
    aiAnswers = data.filled || {};
    const modelEl = document.getElementById('ja-model');
    if (modelEl) modelEl.textContent = data.model_used === 'gemini' ? 'Gemini Flash' : 'Groq Llama';
    renderFields();
    document.getElementById('ja-fill-btn').style.display = 'block';
    document.getElementById('ja-rescan-btn').style.display = 'block';
    setStatus(`Ready - ${detectedFields.length} fields detected`);
  } catch(err) {
    if (err.message.includes('fetch')) {
      setStatus('Backend offline. Run start.bat first.');
    } else {
      setStatus('Error: ' + err.message);
    }
  }
}

function renderFields() {
  const container = document.getElementById('ja-fields');
  container.innerHTML = '';
  detectedFields.forEach((field, i) => {
    const answer = aiAnswers[field.label] || '';
    const div = document.createElement('div');
    div.style.cssText = 'background:#252535;border:1px solid #3a3a5c;border-radius:8px;padding:12px';
    div.innerHTML = `
      <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#94a3b8;margin-bottom:6px">${field.label}${field.required ? ' *' : ''} <span style="opacity:0.5;font-weight:400;text-transform:lowercase">${field.type}</span></div>
      <textarea data-index="${i}" style="width:100%;background:#1e1e2e;border:1px solid #3a3a5c;border-radius:4px;color:#e2e8f0;padding:8px;font-size:13px;font-family:inherit;resize:vertical;min-height:${answer.length > 100 ? '80px' : '36px'};box-sizing:border-box">${answer}</textarea>
      <div style="display:flex;justify-content:flex-end;margin-top:4px">
        <button onclick="fillOne(${i})" style="background:#4ade80;color:#0f0f1a;border:none;padding:3px 12px;border-radius:4px;cursor:pointer;font-size:11px;font-weight:600">Fill</button>
      </div>
    `;
    container.appendChild(div);
  });
}

function showSkeletons(count) {
  const container = document.getElementById('ja-fields');
  container.innerHTML = Array(Math.min(count, 5)).fill(`
    <div style="background:#252535;border:1px solid #3a3a5c;border-radius:8px;padding:12px">
      <div style="background:#3a3a5c;height:10px;width:40%;border-radius:4px;margin-bottom:8px"></div>
      <div style="background:#3a3a5c;height:32px;border-radius:4px"></div>
    </div>
  `).join('');
}

function fillOne(index) {
  const field = detectedFields[index];
  const textarea = document.querySelector(`textarea[data-index="${index}"]`);
  const value = textarea ? textarea.value : (aiAnswers[field.label] || '');
  fillElement(field.element, value);
}

async function fillAllFields() {
  setStatus('Filling all fields...');
  for (let i = 0; i < detectedFields.length; i++) {
    const field = detectedFields[i];
    const textarea = document.querySelector(`textarea[data-index="${i}"]`);
    const value = textarea ? textarea.value : (aiAnswers[field.label] || '');
    if (!value) continue;
    await fillElement(field.element, value);
    await sleep(200);
  }
  setStatus('Done! Review and submit when ready.');
}

function setStatus(text) {
  const el = document.getElementById('ja-status');
  if (el) el.textContent = text;
}

function getJobTitle() {
  const selectors = ['h1','.job-title','.jobs-unified-top-card__job-title','title'];
  for (const s of selectors) {
    const el = document.querySelector(s);
    if (el?.innerText) return el.innerText.trim().substring(0, 80);
  }
  return document.title.substring(0, 80);
}

function getCompany() {
  const selectors = ['.company-name','.jobs-unified-top-card__company-name','.topcard__org-name-link'];
  for (const s of selectors) {
    const el = document.querySelector(s);
    if (el?.innerText) return el.innerText.trim().substring(0, 60);
  }
  return window.location.hostname.replace('www.','').split('.')[0];
}

async function saveApplication() {
  try {
    await fetch(`${BACKEND}/applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        company: getCompany(),
        job_title: getJobTitle(),
        url: window.location.href,
        status: 'applied',
        applied_date: new Date().toISOString().split('T')[0]
      })
    });
    setStatus('Application saved!');
  } catch(e) {
    setStatus('Could not save - is backend running?');
  }
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// START
injectPanel();
