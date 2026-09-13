// Skim Popup Logic

const API_URL = 'http://localhost:3000/api/analyze'

const idleView = document.getElementById('idle-view')
const loadingView = document.getElementById('loading-view')
const resultsView = document.getElementById('results-view')
const errorView = document.getElementById('error-view')

const roleSelect = document.getElementById('role-select')
const btnScanPage = document.getElementById('btn-scan-page')
const btnRescan = document.getElementById('btn-rescan')
const btnRetry = document.getElementById('btn-retry')

function setView(viewName) {
  idleView.classList.add('hidden')
  loadingView.classList.add('hidden')
  resultsView.classList.add('hidden')
  errorView.classList.add('hidden')

  if (viewName === 'idle') idleView.classList.remove('hidden')
  if (viewName === 'loading') loadingView.classList.remove('hidden')
  if (viewName === 'results') resultsView.classList.remove('hidden')
  if (viewName === 'error') errorView.classList.remove('hidden')
}

async function scanActiveTab() {
  setView('loading')

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (!tab?.id) throw new Error('No active browser tab detected.')

    // Request text from content script
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'GET_PAGE_TEXT' })
    if (!response || !response.text || response.text.length < 30) {
      throw new Error('Could not find enough readable text on this page.')
    }

    const role = roleSelect.value || 'buyer'

    // Call Skim Analyze API via background proxy
    const data = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        { action: 'ANALYZE_CONTRACT', text: response.text, role },
        (res) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message))
          } else if (!res || !res.success) {
            reject(new Error(res?.error || 'Analysis failed'))
          } else {
            resolve(res.analysis)
          }
        }
      )
    })

    renderResults(data, tab.id)
    setView('results')
  } catch (err) {
    document.getElementById('error-text').textContent = err.message || 'Scan error.'
    setView('error')
  }
}

function renderResults(data, tabId) {
  document.getElementById('doc-type-badge').textContent = data.documentType || 'Agreement'
  document.getElementById('doc-summary').textContent = data.summary || 'Summary unavailable.'

  const flagsList = document.getElementById('flags-list')
  flagsList.innerHTML = ''

  if (!data.flags || data.flags.length === 0) {
    flagsList.innerHTML = '<div class="flag-desc">No unusual risks detected on this page.</div>'
  } else {
    data.flags.forEach((flag) => {
      const el = document.createElement('div')
      el.className = 'flag-item'
      el.setAttribute('data-severity', flag.severity || 'low')
      el.innerHTML = `
        <div class="flag-top">
          <span class="flag-title">${flag.title}</span>
          <span class="flag-pill">${(flag.severity || 'low').toUpperCase()}</span>
        </div>
        <p class="flag-desc">${flag.explanation}</p>
        ${
          flag.sourceSnippet
            ? `<button class="btn-highlight" data-snippet="${encodeURIComponent(
                flag.sourceSnippet
              )}" data-sev="${flag.severity || 'high'}">📍 Highlight in Page</button>`
            : ''
        }
      `
      flagsList.appendChild(el)
    })

    // Attach in-page highlight click handlers
    flagsList.querySelectorAll('.btn-highlight').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const snippet = decodeURIComponent(e.target.getAttribute('data-snippet'))
        const severity = e.target.getAttribute('data-sev')
        chrome.tabs.sendMessage(tabId, {
          action: 'HIGHLIGHT_CLAUSE',
          snippet,
          severity,
        })
      })
    })
  }

  const keypointsList = document.getElementById('keypoints-list')
  keypointsList.innerHTML = ''
  ;(data.keyPoints || []).forEach((kp) => {
    const li = document.createElement('li')
    li.className = 'keypoint-item'
    li.innerHTML = `<strong>${kp.label}:</strong> ${kp.detail}`
    keypointsList.appendChild(li)
  })
}

btnScanPage.addEventListener('click', scanActiveTab)
btnRescan.addEventListener('click', scanActiveTab)
btnRetry.addEventListener('click', scanActiveTab)