// Skim Background Service Worker — Badge Manager, Context Menus & Network Proxy

const BACKEND_URL = 'http://localhost:3000'

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'skim-scan-selection',
    title: '⚡ Analyze selected fine print with Skim',
    contexts: ['selection'],
  })
})

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'skim-scan-selection' && tab?.id) {
    chrome.tabs.sendMessage(tab.id, { action: 'OPEN_INPAGE_DRAWER' })
  }
})

// Listen for messages from content scripts and popups
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'LEGAL_DOC_DETECTED' && sender.tab?.id) {
    chrome.action.setBadgeText({
      tabId: sender.tab.id,
      text: '!',
    })
    chrome.action.setBadgeBackgroundColor({
      tabId: sender.tab.id,
      color: '#e8604c',
    })
    chrome.action.setTitle({
      tabId: sender.tab.id,
      title: `Skim detected ${message.docType || 'Fine Print'} on this page. Click to scan.`,
    })
    return false
  }

  if (message.action === 'ANALYZE_CONTRACT') {
    // Perform fetch from extension background worker (bypasses webpage CSP & Mixed Content)
    fetch(`${BACKEND_URL}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: message.text, role: message.role || 'neutral' }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}))
          throw new Error(errData.error || `HTTP ${res.status}: Server error`)
        }
        return res.json()
      })
      .then((analysis) => {
        sendResponse({ success: true, analysis })
      })
      .catch((err) => {
        sendResponse({ success: false, error: err.message || 'Failed to connect to Skim backend.' })
      })

    return true // Keep sendResponse channel open for async fetch
  }
})