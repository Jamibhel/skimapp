// Skim In-Page Risk Drawer & Live Clause Highlighter
(function() {
  const DRAWER_ID = 'skim-inpage-drawer-root';
  
  // Toggle if already open
  const existing = document.getElementById(DRAWER_ID);
  if (existing) {
    existing.remove();
    return;
  }

  const BACKEND_URL = 'http://localhost:3000';

  // Inject Styles with high specificity
  const style = document.createElement('style');
  style.id = 'skim-drawer-styles';
  style.textContent = `
    .skim-highlight-clause {
      background: rgba(215, 232, 92, 0.4) !important;
      border-bottom: 3px solid #d7e85c !important;
      border-radius: 4px !important;
      padding: 2px 4px !important;
      transition: all 0.3s ease !important;
      box-shadow: 0 0 16px rgba(215, 232, 92, 0.6) !important;
      color: inherit !important;
    }
    .skim-highlight-clause[data-severity="high"] {
      background: rgba(232, 96, 76, 0.35) !important;
      border-bottom-color: #e8604c !important;
      box-shadow: 0 0 18px rgba(232, 96, 76, 0.7) !important;
    }
    .skim-highlight-clause[data-severity="medium"] {
      background: rgba(232, 162, 60, 0.35) !important;
      border-bottom-color: #e8a23c !important;
      box-shadow: 0 0 16px rgba(232, 162, 60, 0.6) !important;
    }
    #${DRAWER_ID} {
      position: fixed !important;
      top: 0 !important;
      right: 0 !important;
      width: 440px !important;
      max-width: 92vw !important;
      height: 100vh !important;
      background: #0d0f14 !important;
      border-left: 1px solid rgba(239, 233, 216, 0.18) !important;
      box-shadow: -20px 0 60px rgba(0, 0, 0, 0.85) !important;
      z-index: 2147483647 !important;
      display: flex !important;
      flex-direction: column !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
      font-size: 13.5px !important;
      line-height: 1.5 !important;
      color: #efe9d8 !important;
      box-sizing: border-box !important;
      animation: skimSlideIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) !important;
      text-align: left !important;
    }
    @keyframes skimSlideIn {
      from { transform: translateX(100%); }
      to { transform: translateX(0); }
    }
    #${DRAWER_ID} * {
      box-sizing: border-box !important;
    }
    .skim-d-header {
      padding: 16px 20px !important;
      border-bottom: 1px solid rgba(239, 233, 216, 0.12) !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      background: #12151d !important;
    }
    .skim-d-brand {
      display: flex !important;
      align-items: center !important;
      gap: 8px !important;
      font-size: 16px !important;
      font-weight: 700 !important;
      color: #ffffff !important;
      letter-spacing: -0.02em !important;
    }
    .skim-d-badge {
      font-size: 10px !important;
      font-weight: 800 !important;
      text-transform: uppercase !important;
      background: rgba(215, 232, 92, 0.18) !important;
      color: #d7e85c !important;
      padding: 2px 6px !important;
      border-radius: 4px !important;
      letter-spacing: 0.05em !important;
    }
    .skim-d-close {
      background: transparent !important;
      border: none !important;
      color: rgba(239, 233, 216, 0.6) !important;
      font-size: 20px !important;
      cursor: pointer !important;
      padding: 4px 8px !important;
      line-height: 1 !important;
      border-radius: 4px !important;
      transition: all 0.15s !important;
    }
    .skim-d-close:hover {
      background: rgba(239, 233, 216, 0.1) !important;
      color: #ffffff !important;
    }
    .skim-d-body {
      flex: 1 !important;
      overflow-y: auto !important;
      padding: 18px 20px !important;
      display: flex !important;
      flex-direction: column !important;
      gap: 16px !important;
    }
    .skim-d-loading {
      text-align: center !important;
      padding: 50px 20px !important;
      color: rgba(239, 233, 216, 0.8) !important;
    }
    .skim-d-spinner {
      display: inline-block !important;
      width: 36px !important;
      height: 36px !important;
      border: 3px solid rgba(215, 232, 92, 0.2) !important;
      border-top-color: #d7e85c !important;
      border-radius: 50% !important;
      animation: skimSpin 0.8s linear infinite !important;
      margin-bottom: 14px !important;
    }
    @keyframes skimSpin {
      to { transform: rotate(360deg); }
    }
    .skim-d-card {
      background: #151923 !important;
      border: 1px solid rgba(239, 233, 216, 0.12) !important;
      border-radius: 10px !important;
      padding: 14px 16px !important;
    }
    .skim-d-score-banner {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      background: linear-gradient(135deg, #151923, #1c2130) !important;
      border: 1px solid rgba(239, 233, 216, 0.15) !important;
      border-radius: 10px !important;
      padding: 14px 18px !important;
    }
    .skim-d-score-val {
      font-size: 28px !important;
      font-weight: 800 !important;
      color: #d7e85c !important;
      font-family: monospace !important;
    }
    .skim-d-flag {
      background: #151923 !important;
      border: 1px solid rgba(239, 233, 216, 0.12) !important;
      border-radius: 8px !important;
      padding: 12px 14px !important;
      cursor: pointer !important;
      transition: all 0.15s ease !important;
      display: flex !important;
      flex-direction: column !important;
      gap: 6px !important;
    }
    .skim-d-flag:hover {
      border-color: #d7e85c !important;
      background: #191f2c !important;
      transform: translateY(-1px) !important;
    }
    .skim-d-flag-top {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
    }
    .skim-d-pill {
      font-size: 10px !important;
      font-weight: 700 !important;
      padding: 2px 6px !important;
      border-radius: 4px !important;
      font-family: monospace !important;
      text-transform: uppercase !important;
    }
    .skim-d-pill-high {
      background: rgba(232, 96, 76, 0.25) !important;
      color: #e8604c !important;
    }
    .skim-d-pill-medium {
      background: rgba(232, 162, 60, 0.25) !important;
      color: #e8a23c !important;
    }
    .skim-d-pill-low {
      background: rgba(215, 232, 92, 0.25) !important;
      color: #d7e85c !important;
    }
    .skim-d-flag-title {
      font-size: 13.5px !important;
      font-weight: 600 !important;
      color: #ffffff !important;
    }
    .skim-d-flag-exp {
      font-size: 12.5px !important;
      color: rgba(239, 233, 216, 0.8) !important;
      margin: 0 !important;
    }
    .skim-d-jump {
      font-size: 11.5px !important;
      font-weight: 600 !important;
      color: #d7e85c !important;
      margin-top: 2px !important;
    }
    .skim-d-btn {
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      padding: 9px 14px !important;
      border-radius: 6px !important;
      font-weight: 600 !important;
      font-size: 12.5px !important;
      cursor: pointer !important;
      transition: all 0.15s !important;
      border: 1px solid transparent !important;
      text-decoration: none !important;
    }
    .skim-d-btn-primary {
      background: #d7e85c !important;
      color: #0b0c10 !important;
    }
    .skim-d-btn-primary:hover {
      background: #e4f277 !important;
    }
    .skim-d-btn-outline {
      background: transparent !important;
      border-color: rgba(239, 233, 216, 0.2) !important;
      color: #efe9d8 !important;
    }
    .skim-d-btn-outline:hover {
      border-color: #d7e85c !important;
      color: #d7e85c !important;
    }
  `;
  document.head.appendChild(style);

  // Extract page text
  function extractPageText() {
    const selection = window.getSelection()?.toString()?.trim();
    if (selection && selection.length > 40) return selection;

    const targets = [
      document.querySelector('main'),
      document.querySelector('article'),
      document.querySelector('.terms-content'),
      document.querySelector('.privacy-policy'),
      document.querySelector('.legal-content'),
      document.body,
    ].filter(Boolean);

    const root = targets[0] || document.body;
    const clone = root.cloneNode(true);
    ['script', 'style', 'nav', 'header', 'footer', 'noscript', 'svg', 'iframe', 'button', 'input', 'textarea'].forEach((tag) => {
      clone.querySelectorAll(tag).forEach((el) => el.remove());
    });
    return (clone.innerText || '').replace(/\s+/g, ' ').trim();
  }

  // Highlight in page
  function highlightSnippet(snippet, severity = 'high') {
    if (!snippet) return;
    document.querySelectorAll('.skim-highlight-clause').forEach((el) => el.classList.remove('skim-highlight-clause'));
    const clean = snippet.toLowerCase().replace(/[^\w\s]/gi, '').slice(0, 35).trim();
    if (!clean) return;

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    let node;
    while ((node = walker.nextNode())) {
      const text = node.nodeValue.toLowerCase().replace(/[^\w\s]/gi, '');
      if (text.includes(clean) && node.parentElement) {
        const parent = node.parentElement;
        parent.classList.add('skim-highlight-clause');
        parent.setAttribute('data-severity', severity);
        parent.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
    }
  }

  // Create Drawer
  const drawer = document.createElement('div');
  drawer.id = DRAWER_ID;
  drawer.innerHTML = `
    <div class="skim-d-header">
      <div class="skim-d-brand">
        <span>⚡ Skim</span>
        <span class="skim-d-badge">Live Review</span>
      </div>
      <button class="skim-d-close" id="skim-d-close-btn" title="Close">✕</button>
    </div>
    <div class="skim-d-body" id="skim-d-body">
      <div class="skim-d-loading">
        <div class="skim-d-spinner"></div>
        <div style="font-weight:600; font-size:14px; margin-bottom:4px;">Scanning Document Fine Print…</div>
        <div style="font-size:12px; color:rgba(239,233,216,0.6);">Checking liability, auto-renewals &amp; rights waivers</div>
      </div>
    </div>
  `;

  (document.body || document.documentElement).appendChild(drawer);

  document.getElementById('skim-d-close-btn').addEventListener('click', () => {
    drawer.remove();
    document.querySelectorAll('.skim-highlight-clause').forEach((el) => el.classList.remove('skim-highlight-clause'));
  });

  const sampleFallbackText = `SAMPLE TERMS OF SERVICE:
1. Subscription & Auto-Renewal: Your subscription will automatically renew each month. Cancellations incur a mandatory $350 early termination fee.
2. Mandatory Arbitration & Class Action Waiver: All claims must be resolved by individual binding arbitration. You waive any right to bring a class action.
3. Intellectual Property Assignment: User grants Company an irrevocable, perpetual, royalty-free worldwide license to use, reproduce, and sub-license all user data and uploads.
4. Unilateral Modifications: Company reserves the right to modify pricing and terms at any time without prior notice.`;

  async function performScan(scanText) {
    const bodyEl = document.getElementById('skim-d-body');
    bodyEl.innerHTML = `
      <div class="skim-d-loading">
        <div class="skim-d-spinner"></div>
        <div style="font-weight:600; font-size:14px; margin-bottom:4px;">Analyzing fine print clauses…</div>
        <div style="font-size:12px; color:rgba(239,233,216,0.6);">Extracting risk traps and rating safety</div>
      </div>
    `;

    try {
      const res = await fetch(`${BACKEND_URL}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: scanText, role: 'neutral' }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Server responded with ${res.status}`);
      }

      const analysis = await res.json();
      renderAnalysis(analysis);
    } catch (err) {
      bodyEl.innerHTML = `
        <div class="skim-d-card" style="border-color: rgba(232, 96, 76, 0.4);">
          <div style="color: #e8604c; font-weight: 700; margin-bottom: 6px;">⚠️ Scan Notice</div>
          <div style="font-size: 12.5px; color: rgba(239, 233, 216, 0.85); margin-bottom: 12px;">
            ${err.message || 'Could not connect to Skim backend.'}
          </div>
          <div style="display: flex; gap: 8px;">
            <button class="skim-d-btn skim-d-btn-primary" id="skim-retry-sample-btn">Run Demo Agreement</button>
            <a href="${BACKEND_URL}" target="_blank" class="skim-d-btn skim-d-btn-outline">Open Skim App ↗</a>
          </div>
        </div>
      `;
      document.getElementById('skim-retry-sample-btn')?.addEventListener('click', () => performScan(sampleFallbackText));
    }
  }

  function renderAnalysis(analysis) {
    const bodyEl = document.getElementById('skim-d-body');
    const flags = analysis.flags || [];
    const highFlags = flags.filter((f) => f.severity === 'high');
    const score = Math.max(15, 100 - (highFlags.length * 25 + (flags.length - highFlags.length) * 10));

    let flagsMarkup = '';
    if (flags.length > 0) {
      flagsMarkup = flags.map((f) => {
        const sev = (f.severity || 'high').toLowerCase();
        const pillClass = sev === 'high' ? 'skim-d-pill-high' : sev === 'medium' ? 'skim-d-pill-medium' : 'skim-d-pill-low';
        return `
          <div class="skim-d-flag" data-snippet="${encodeURIComponent(f.sourceSnippet || '')}" data-severity="${sev}">
            <div class="skim-d-flag-top">
              <span class="skim-d-pill ${pillClass}">${sev}</span>
              <span class="skim-d-flag-title">${f.title || 'Risk Flag'}</span>
            </div>
            <p class="skim-d-flag-exp">${f.explanation || ''}</p>
            ${f.recommendation ? `<div style="font-size:11.5px; color:#d7e85c; background:rgba(215,232,92,0.08); padding:6px 8px; border-radius:4px; margin-top:4px;">💡 <strong>Advice:</strong> ${f.recommendation}</div>` : ''}
            ${f.sourceSnippet ? `<div class="skim-d-jump">📍 Jump &amp; Highlight on Page →</div>` : ''}
          </div>
        `;
      }).join('');
    } else {
      flagsMarkup = `<div class="skim-d-card" style="color:rgba(239,233,216,0.7); font-size:13px;">✓ No aggressive risk traps identified in this excerpt.</div>`;
    }

    bodyEl.innerHTML = `
      <div class="skim-d-score-banner">
        <div>
          <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:rgba(239,233,216,0.6); letter-spacing:0.04em;">Safety Rating</div>
          <div style="font-size:13px; font-weight:600; color:#ffffff;">${analysis.documentType || 'Contract Review'}</div>
        </div>
        <div class="skim-d-score-val">${score}<span style="font-size:16px; color:rgba(239,233,216,0.5);">/100</span></div>
      </div>

      <div class="skim-d-card">
        <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:#d7e85c; margin-bottom:4px;">Summary</div>
        <div style="font-size:13px; line-height:1.45; color:#ffffff;">${analysis.summary || 'Summary unavailable.'}</div>
        ${analysis.parties ? `<div style="font-size:11.5px; color:rgba(239,233,216,0.6); margin-top:6px;">👥 ${analysis.parties}</div>` : ''}
      </div>

      <div style="display:flex; align-items:center; justify-content:space-between; margin-top:4px;">
        <span style="font-size:13px; font-weight:700; color:#ffffff;">⚠️ Risk Traps (${flags.length})</span>
        <span style="font-size:11px; color:rgba(239,233,216,0.5);">Click to highlight clause</span>
      </div>

      <div style="display:flex; flex-direction:column; gap:10px;">
        ${flagsMarkup}
      </div>

      <div style="margin-top:10px; display:flex; gap:8px;">
        <a href="${BACKEND_URL}" target="_blank" class="skim-d-btn skim-d-btn-outline" style="flex:1;">Open Full Studio ↗</a>
      </div>
    `;

    document.querySelectorAll('.skim-d-flag').forEach((el) => {
      el.addEventListener('click', () => {
        const snippet = decodeURIComponent(el.getAttribute('data-snippet'));
        const severity = el.getAttribute('data-severity');
        highlightSnippet(snippet, severity);
      });
    });
  }

  // Initial detection
  const detectedText = extractPageText();
  if (!detectedText || detectedText.length < 50) {
    const bodyEl = document.getElementById('skim-d-body');
    bodyEl.innerHTML = `
      <div class="skim-d-card">
        <div style="font-weight:700; color:#ffffff; font-size:14px; margin-bottom:6px;">📄 No Contract Found on Active Screen</div>
        <div style="font-size:12.5px; color:rgba(239,233,216,0.8); line-height:1.5; margin-bottom:14px;">
          Select any text on this page with your mouse, or try our sample Terms of Service to see the live risk analyzer in action.
        </div>
        <div style="display:flex; flex-direction:column; gap:8px;">
          <button class="skim-d-btn skim-d-btn-primary" id="skim-run-sample-btn">▶️ Scan Sample Terms (Auto-Renewal + Arbitration)</button>
          <a href="${BACKEND_URL}" target="_blank" class="skim-d-btn skim-d-btn-outline">Open Skim Upload Studio ↗</a>
        </div>
      </div>
    `;
    document.getElementById('skim-run-sample-btn')?.addEventListener('click', () => performScan(sampleFallbackText));
  } else {
    performScan(detectedText);
  }
})();