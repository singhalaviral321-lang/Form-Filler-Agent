const BACKEND = 'http://localhost:8000';

async function checkBackend() {
  try {
    const res = await fetch(`${BACKEND}/health`, { signal: AbortSignal.timeout(3000) });
    const data = await res.json();
    document.getElementById('status-dot').style.background = '#4ade80';
    document.getElementById('status-text').textContent = 'Backend Online';
    return true;
  } catch {
    document.getElementById('status-dot').style.background = '#f87171';
    document.getElementById('status-text').textContent = 'Backend Offline';
    return false;
  }
}

async function getStats() {
  try {
    const [profile, apps] = await Promise.all([
      fetch(`${BACKEND}/profile`).then(r => r.json()),
      fetch(`${BACKEND}/applications`).then(r => r.json())
    ]);
    document.getElementById('app-count').textContent = Array.isArray(apps) ? apps.length : 0;
    document.getElementById('profile-status').textContent = profile.onboarding_required ? 'Not set up' : 'Saved';
  } catch {
    document.getElementById('app-count').textContent = '0';
    document.getElementById('profile-status').textContent = 'Unknown';
  }
}

document.getElementById('open-panel').onclick = () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    chrome.scripting.executeScript({
      target: { tabId: tabs[0].id },
      func: () => {
        let panel = document.getElementById('ja-agent-panel');
        if (!panel) {
          // Panel not injected yet - inject content script
          return;
        }
        panel.style.right = '0px';
        document.body.style.marginRight = '400px';
      }
    });
    window.close();
  });
};

document.getElementById('scan-fill').onclick = () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    chrome.scripting.executeScript({
      target: { tabId: tabs[0].id },
      files: ['content.js']
    }).then(() => {
      setTimeout(() => {
        chrome.scripting.executeScript({
          target: { tabId: tabs[0].id },
          func: () => {
            if (typeof scanAndFetch === 'function') scanAndFetch();
          }
        });
      }, 500);
    });
    window.close();
  });
};

document.getElementById('open-dashboard').onclick = () => {
  chrome.tabs.create({ url: 'http://localhost:5173' });
  window.close();
};

document.getElementById('trigger-mode').onchange = (e) => {
  chrome.storage.local.set({ triggerMode: e.target.value });
};

chrome.storage.local.get(['triggerMode'], (data) => {
  if (data.triggerMode) {
    document.getElementById('trigger-mode').value = data.triggerMode;
  }
});

checkBackend();
getStats();
