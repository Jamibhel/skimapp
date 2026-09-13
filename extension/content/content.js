// Skim Content Script — Auto-Detection, In-Page Prompt, and Live Clause Highlighter

const BACKEND_URL = 'http://localhost:3000'

// 1. Detection Heuristics for Terms, Policies, and Contracts
function detectLegalDocument() {
  const url = window.location.href.toLowerCase()
  const title = document.title.toLowerCase()
  const h1 = document.querySelector('h1')?.innerText?.toLowerCase() || ''
  const h2 = document.querySelector('h2')?.innerText?.toLowerCase() || ''

  const legalUrlKeywords = [
    '/terms', '/tos', '/privacy', '/legal', '/agreement',
    '/eula', '/license', '/conditions', '/contract', '/policy',
    '/subscribe', '/checkout', '/user-agreement', '/service-agreement'
  ]

  const legalTitleKeywords = [
    'terms of service', 'terms and conditions', 'terms of use',
    'privacy policy', 'user agreement', 'subscriber agreement',
    'master services agreement', 'end user license agreement',
    'rental agreement', 'lease agreement', 'non-disclosure agreement'
  ]

  const isUrlMatch = legalUrlKeywords.some((k) => url.includes(k))
  const isTitleMatch = legalTitleKeywords.some((k) => title.includes(k) || h1.includes(k) || h2.includes(k))

  // Sample body text for dense legal terms
  const bodySample = document.body?.innerText?.slice(0, 5000)?.toLowerCase() || ''
  const legalPhrases = [
    'indemnify and hold harmless',
    'binding arbitration',
    'class action waiver',
    'limitation of liability',
    'governing law',
    'automatic renewal',
    'these terms constitute',
    'by clicking accept',
    'by accessing or using'
  ]
  const matchedPhrases = legalPhrases.filter((p) => bodySample.includes(p))
  const isPhraseMatch = matchedPhrases.length >= 2

  if (isUrlMatch || isTitleMatch || isPhraseMatch) {
    let docType = 'Terms & Conditions'
    if (url.includes('privacy') || title.includes('privacy')) docType = 'Privacy Policy'
    else if (url.includes('lease') || title.includes('lease')) docType = 'Lease Agreement'
    else if (url.includes('eula') || title.includes('eula')) docType = 'Software License / EULA'
    else if (url.includes('nda') || title.includes('nda')) docType = 'Non-Disclosure Agreement'
    return { detected: true, docType }
  }

  return { detected: false }
}

function getCleanPageText() {
  const selection = window.getSelection()?.toString()?.trim()
  if (selection && selection.length > 50) {
    return selection
  }

  const targets = [
    document.querySelector('main'),
    document.querySelector('article'),
    document.querySelector('.terms-content'),
    document.querySelector('.privacy-policy'),
    document.querySelector('.legal-content'),
    document.body,
  ].filter(Boolean)

  const root = targets[0] || document.body
  const clone = root.cloneNode(true)

  const removeTags = ['script', 'style', 'nav', 'header', 'footer', 'noscript', 'svg', 'iframe', 'button']
  removeTags.forEach((tag) => {
    clone.querySelectorAll(tag).forEach((el) => el.remove())
  })

  return clone.innerText.replace(/\s+/g, ' ').trim()
}

function injectHighlightStyles() {
  if (document.getElementById('skim-highlight-styles')) return
  const style = document.createElement('style')
  style.id = 'skim-highlight-styles'
  style.textContent = `
    .skim-highlight-clause {
      background: rgba(215, 232, 92, 0.35) !important;
      border-bottom: 2.5px solid #d7e85c !important;
      border-radius: 4px !important;
      padding: 2px 4px !important;
      transition: all 0.3s ease !important;
      box-shadow: 0 0 12px rgba(215, 232, 92, 0.4) !important;
    }
    .skim-highlight-clause[data-severity="high"] {
      background: rgba(232, 96, 76, 0.28) !important;
      border-bottom-color: #e8604c !important;
      box-shadow: 0 0 14px rgba(232, 96, 76, 0.5) !important;
    }
    .skim-highlight-clause[data-severity="medium"] {
      background: rgba(232, 162, 60, 0.28) !important;
      border-bottom-color: #e8a23c !important;
    }

    /* Skim Floating Toast Notification */
    #skim-floating-toast {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 2147483640;
      background: #0e1017;
      border: 1px solid rgba(215, 232, 92, 0.35);
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.7), 0 0 20px rgba(215, 232, 92, 0.15);
      border-radius: 12px;
      padding: 14px 18px;
      color: #efe9d8;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      align-items: center;
      gap: 14px;
      max-width: 420px;
      animation: skimSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @keyframes skimSlideIn {
      from { transform: translateY(30px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    .skim-toast-icon {
      font-size: 22px;
      flex-shrink: 0;
    }

    .skim-toast-body {
      flex: 1;
    }

    .skim-toast-title {
      font-weight: 600;
      font-size: 13.5px;
      color: #ffffff;
      margin-bottom: 2px;
    }

    .skim-toast-sub {
      font-size: 12px;
      color: rgba(239, 233, 216, 0.7);
      line-height: 1.35;
    }

    .skim-toast-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .skim-btn-scan {
      background: #d7e85c;
      color: #0b0c10;
      border: none;
      font-weight: 700;
      font-size: 12px;
      padding: 7px 12px;
      border-radius: 6px;
      cursor: pointer;
      transition: opacity 0.15s;
    }

    .skim-btn-scan:hover {
      opacity: 0.9;
    }

    .skim-btn-dismiss {
      background: transparent;
      color: rgba(239, 233, 216, 0.6);
      border: none;
      font-size: 16px;
      cursor: pointer;
      padding: 4px;
    }

    .skim-btn-dismiss:hover {
      color: #ffffff;
    }

    /* Skim In-Page Slide-Over Drawer */
    #skim-inpage-drawer {
      position: fixed;
      top: 0;
      right: 0;
      width: 420px;
      max-width: 90vw;
      height: 100vh;
      background: #0b0c10;
      border-left: 1px solid rgba(239, 233, 216, 0.15);
      box-shadow: -16px 0 50px rgba(0, 0, 0, 0.8);
      z-index: 2147483647;
      display: flex;
      flex-direction: column;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #efe9d8;
      animation: skimDrawerIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @keyframes skimDrawerIn {
      from { transform: translateX(100%); }
      to { transform: translateX(0); }
    }

    .skim-drawer-header {
      padding: 18px 20px;
      border-bottom: 1px solid rgba(239, 233, 216, 0.1);
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #0e1017;
    }

    .skim-drawer-title {
      font-size: 16px;
      font-weight: 700;
      color: #ffffff;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .skim-drawer-close {
      background: transparent;
      border: none;
      color: rgba(239, 233, 216, 0.6);
      font-size: 18px;
      cursor: pointer;
    }

    .skim-drawer-content {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .skim-drawer-summary {
      background: #141720;
      border: 1px solid rgba(239, 233, 216, 0.1);
      padding: 14px;
      border-radius: 8px;
      font-size: 13px;
      line-height: 1.5;
    }

    .skim-flag-item {
      background: #141720;
      border: 1px solid rgba(239, 233, 216, 0.1);
      border-radius: 8px;
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      cursor: pointer;
      transition: border-color 0.15s;
    }

    .skim-flag-item:hover {
      border-color: #d7e85c;
    }

    .skim-flag-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .skim-flag-pill {
      font-size: 10px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 4px;
      text-transform: uppercase;
      font-family: monospace;
    }

    .skim-flag-pill[data-severity="high"] {
      background: rgba(232, 96, 76, 0.2);
      color: #e8604c;
    }

    .skim-flag-pill[data-severity="medium"] {
      background: rgba(232, 162, 60, 0.2);
      color: #e8a23c;
    }

    .skim-flag-pill[data-severity="low"] {
      background: rgba(215, 232, 92, 0.2);
      color: #d7e85c;
    }

    .skim-flag-title {
      font-size: 13.5px;
      font-weight: 600;
      color: #ffffff;
    }

    .skim-flag-exp {
      font-size: 12.5px;
      color: rgba(239, 233, 216, 0.8);
      line-height: 1.4;
      margin: 0;
    }

    .skim-jump-tag {
      font-size: 11px;
      color: #d7e85c;
      font-weight: 600;
      margin-top: 4px;
    }
  `
  document.head.appendChild(style)
}

function highlightInPage(snippet, severity = 'high') {
  if (!snippet) return false
  injectHighlightStyles()

  document.querySelectorAll('.skim-highlight-clause').forEach((el) => {
    el.classList.remove('skim-highlight-clause')
  })

  const cleanSnippet = snippet.toLowerCase().replace(/[^\w\s]/gi, '').slice(0, 30)
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false)

  let node
  while ((node = walker.nextNode())) {
    const text = node.nodeValue.toLowerCase().replace(/[^\w\s]/gi, '')
    if (text.includes(cleanSnippet) && node.parentElement) {
      const parent = node.parentElement
      parent.classList.add('skim-highlight-clause')
      parent.setAttribute('data-severity', severity)
      parent.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return true
    }
  }

  return false
}

// 2. Render Floating Toast Prompt
function showSmartDetectionToast(docType) {
  if (document.getElementById('skim-floating-toast') || document.getElementById('skim-inpage-drawer')) return
  injectHighlightStyles()

  const toast = document.createElement('div')
  toast.id = 'skim-floating-toast'
  toast.innerHTML = `
    <div class="skim-toast-icon">⚡</div>
    <div class="skim-toast-body">
      <div class="skim-toast-title">Skim detected ${docType}</div>
      <div class="skim-toast-sub">Want a plain-English review for auto-renewals &amp; risk traps?</div>
    </div>
    <div class="skim-toast-actions">
      <button class="skim-btn-scan" id="skim-toast-scan-btn">Scan Now</button>
      <button class="skim-btn-dismiss" id="skim-toast-dismiss-btn" title="Dismiss">✕</button>
    </div>
  `

  document.body.appendChild(toast)

  document.getElementById('skim-toast-dismiss-btn').addEventListener('click', () => {
    toast.remove()
  })

  document.getElementById('skim-toast-scan-btn').addEventListener('click', () => {
    toast.remove()
    openInPageDrawer()
  })
}

// 3. Render In-Page Live Drawer
async function openInPageDrawer() {
  if (document.getElementById('skim-inpage-drawer')) return
  injectHighlightStyles()

  const drawer = document.createElement('div')
  drawer.id = 'skim-inpage-drawer'
  drawer.innerHTML = `
    <div class="skim-drawer-header">
      <div class="skim-drawer-title">
        <span>⚡ Skim Live Review</span>
      </div>
      <button class="skim-drawer-close" id="skim-drawer-close-btn">✕</button>
    </div>
    <div class="skim-drawer-content" id="skim-drawer-body">
      <div style="text-align:center; padding:40px 20px; color:rgba(239,233,216,0.7); font-size:13px;">
        <div style="font-size:24px; margin-bottom:10px;">⚡</div>
        Reading and scanning page fine print…
      </div>
    </div>
  `

  document.body.appendChild(drawer)

  document.getElementById('skim-drawer-close-btn').addEventListener('click', () => {
    drawer.remove()
  })

  const text = getCleanPageText()
  if (!text || text.length < 50) {
    document.getElementById('skim-drawer-body').innerHTML = `
      <div style="color:#e8604c; font-size:13px;">Couldn't extract readable text from this page.</div>
    `
    return
  }

  try {
    const response = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        { action: 'ANALYZE_CONTRACT', text, role: 'neutral' },
        (res) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message))
          } else if (!res || !res.success) {
            reject(new Error(res?.error || 'Analysis request failed'))
          } else {
            resolve(res.analysis)
          }
        }
      )
    })

    const analysis = response

    let flagsHtml = ''
    if (analysis.flags && analysis.flags.length > 0) {
      flagsHtml = analysis.flags
        .map(
          (f) => `
          <div class="skim-flag-item" data-snippet="${encodeURIComponent(f.sourceSnippet || '')}" data-severity="${f.severity || 'high'}">
            <div class="skim-flag-top">
              <span class="skim-flag-pill" data-severity="${f.severity || 'low'}">${(f.severity || 'low').toUpperCase()}</span>
              <span class="skim-flag-title">${f.title}</span>
            </div>
            <p class="skim-flag-exp">${f.explanation}</p>
            ${f.sourceSnippet ? '<div class="skim-jump-tag">📍 Highlight in page →</div>' : ''}
          </div>
        `
        )
        .join('')
    } else {
      flagsHtml = '<div style="color:rgba(239,233,216,0.6); font-size:13px;">No significant risks or traps detected.</div>'
    }

    document.getElementById('skim-drawer-body').innerHTML = `
      <div class="skim-drawer-summary">
        <strong>${analysis.documentType || 'Fine Print Analysis'}</strong>
        <p style="margin:6px 0 0; color:rgba(239,233,216,0.85);">${analysis.summary}</p>
      </div>
      <div style="font-size:13px; font-weight:700; color:#ffffff;">⚠️ Risk Traps (${analysis.flags?.length || 0})</div>
      <div style="display:flex; flex-direction:column; gap:10px;">
        ${flagsHtml}
      </div>
    `

    // Attach click listeners to flags to jump and highlight in page
    document.querySelectorAll('.skim-flag-item').forEach((el) => {
      el.addEventListener('click', () => {
        const snippet = decodeURIComponent(el.getAttribute('data-snippet'))
        const severity = el.getAttribute('data-severity')
        highlightInPage(snippet, severity)
      })
    })
  } catch (err) {
    document.getElementById('skim-drawer-body').innerHTML = `
      <div style="color:#e8604c; font-size:13px;">Scan error: Make sure Skim server is running at ${BACKEND_URL}.</div>
    `
  }
}

// 4. Run Automatic Detection on Page Load
const detection = detectLegalDocument()
if (detection.detected) {
  // Notify background script to set extension icon badge
  chrome.runtime.sendMessage({ action: 'LEGAL_DOC_DETECTED', docType: detection.docType })
  // Show in-page toast prompt after 1.2s delay for pleasant UX
  setTimeout(() => {
    showSmartDetectionToast(detection.docType)
  }, 1200)
}

// 5. Message Listener for Popup communication
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'GET_PAGE_TEXT') {
    const text = getCleanPageText()
    sendResponse({ text, url: window.location.href, title: document.title })
  } else if (request.action === 'HIGHLIGHT_CLAUSE') {
    const found = highlightInPage(request.snippet, request.severity)
    sendResponse({ success: found })
  } else if (request.action === 'OPEN_INPAGE_DRAWER') {
    openInPageDrawer()
    sendResponse({ success: true })
  }
  return true
})