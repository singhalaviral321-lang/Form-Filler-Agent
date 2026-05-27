chrome.action.onClicked.addListener((tab) => {
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const panel = document.getElementById('ja-agent-panel');
      if (panel) {
        const isOpen = panel.style.right === '0px';
        panel.style.right = isOpen ? '-420px' : '0px';
        document.body.style.marginRight = isOpen ? '0px' : '400px';
      }
    }
  });
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'OPEN_PANEL') {
    chrome.scripting.executeScript({
      target: { tabId: sender.tab.id },
      func: () => {
        const panel = document.getElementById('ja-agent-panel');
        if (panel) {
          panel.style.right = '0px';
          document.body.style.marginRight = '400px';
        }
      }
    });
  }
  if (msg.type === 'SCAN_AND_FILL') {
    chrome.scripting.executeScript({
      target: { tabId: sender.tab.id },
      func: () => {
        if (typeof scanAndFetch === 'function') scanAndFetch();
      }
    });
  }
});
