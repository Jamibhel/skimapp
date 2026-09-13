'use client'

import { useState } from 'react'

export default function BookmarkletModal({ isOpen, onClose }) {
  const [copied, setCopied] = useState(false)
  const [activeTab, setActiveTab] = useState('bookmarklet') // 'bookmarklet' | 'extension'

  if (!isOpen) return null

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'
  const bookmarkletHref = `javascript:(function(){const sel=window.getSelection()?.toString()?.trim();const text=sel&&sel.length>40?sel:document.body.innerText.replace(/\\s+/g,' ').trim();const host=window.location.hostname;const w=450,h=840;const left=(window.screen.availWidth||screen.width)-w-20;const top=40;const scanUrl='${origin}/scan?src='+encodeURIComponent(host)+'&text='+encodeURIComponent(text.slice(0,35000));window.open(scanUrl,'skim_scan_win','width='+w+',height='+h+',left='+left+',top='+top+',menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=yes');})();`

  const handleCopy = () => {
    navigator.clipboard.writeText(bookmarkletHref)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleTestNow = () => {
    const sample = `SAMPLE TERMS OF SERVICE:
1. Subscription & Auto-Renewal: Your subscription will automatically renew each month. Cancellations incur a mandatory $350 early termination fee.
2. Mandatory Arbitration & Class Action Waiver: All claims must be resolved by individual binding arbitration. You waive any right to bring a class action.
3. Intellectual Property Assignment: User grants Company an irrevocable, perpetual, royalty-free worldwide license to use, reproduce, and sub-license all user data and uploads.
4. Unilateral Modifications: Company reserves the right to modify pricing and terms at any time without prior notice.`
    const w = 450, h = 840
    const left = (window.screen?.availWidth || screen.width) - w - 20
    const scanUrl = `${origin}/scan?src=Demo%20Agreement&text=${encodeURIComponent(sample)}`
    window.open(scanUrl, 'skim_scan_win', `width=${w},height=${h},left=${left},top=40,menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=yes`)
    onClose()
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card bookmarklet-modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Close modal">
          ✕
        </button>

        <div className="modal-header">
          <div className="bookmarklet-header-badge">⚡ Real-Time Web Scanner</div>
          <h2 className="modal-title">Scan Fine Print on Any Website</h2>
          <p className="modal-sub">
            Choose how you want to scan live websites: using the <strong>1-Click Bookmarklet</strong> or the <strong>Chrome Extension</strong>.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
          <button
            type="button"
            className={activeTab === 'bookmarklet' ? 'btn-primary' : 'btn-secondary'}
            style={{ flex: 1, padding: '8px 12px', fontSize: '13px' }}
            onClick={() => setActiveTab('bookmarklet')}
          >
            ⚡ 1-Click Bookmarklet (Zero-Install)
          </button>
          <button
            type="button"
            className={activeTab === 'extension' ? 'btn-primary' : 'btn-secondary'}
            style={{ flex: 1, padding: '8px 12px', fontSize: '13px' }}
            onClick={() => setActiveTab('extension')}
          >
            🧩 Chrome Extension (Native)
          </button>
        </div>

        {activeTab === 'bookmarklet' ? (
          <>
            <div className="bookmarklet-drag-container">
              <div className="drag-hint">👇 Drag this glowing button straight to your Bookmarks Bar:</div>
              <a
                href={bookmarkletHref}
                className="btn-bookmarklet-draggable"
                onClick={(e) => e.preventDefault()}
                title="Drag me to your Bookmarks bar!"
              >
                ⚡ Skim Fine Print
              </a>
              <div className="drag-subtext">
                (Shortcut: Press <kbd>Ctrl + Shift + B</kbd> or <kbd>Cmd + Shift + B</kbd> if your bookmarks bar is hidden)
              </div>
            </div>

            <div className="bookmarklet-steps-grid">
              <div className="b-step-item">
                <span className="b-step-num">1</span>
                <div className="b-step-text">
                  <strong>Drag &amp; Drop</strong>
                  <span>Drop the button into your browser bookmarks bar once.</span>
                </div>
              </div>
              <div className="b-step-item">
                <span className="b-step-num">2</span>
                <div className="b-step-text">
                  <strong>Browse Anywhere</strong>
                  <span>Visit any Terms of Service, Privacy Policy, or checkout page.</span>
                </div>
              </div>
              <div className="b-step-item">
                <span className="b-step-num">3</span>
                <div className="b-step-text">
                  <strong>1-Click Skim</strong>
                  <span>Click the bookmark to open the risk drawer &amp; highlight clauses.</span>
                </div>
              </div>
            </div>

            <div className="bookmarklet-actions-row">
              <button type="button" className="btn-secondary btn-copy-bookmarklet" onClick={handleCopy}>
                {copied ? '✓ Copied Script!' : '📋 Copy Bookmarklet Code'}
              </button>
              <button type="button" className="btn-primary btn-test-live" onClick={handleTestNow}>
                ▶️ Test Live Drawer Right Now
              </button>
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ background: '#141720', border: '1px solid rgba(239,233,216,0.12)', borderRadius: '8px', padding: '14px', fontSize: '13px', lineHeight: '1.5' }}>
              <div style={{ fontWeight: 700, color: '#d7e85c', marginBottom: '8px' }}>📂 Load Extension in 10 Seconds:</div>
              <ol style={{ paddingLeft: '20px', margin: 0, display: 'flex', flexDirection: 'column', gap: '6px', color: 'rgba(239,233,216,0.9)' }}>
                <li>Open Chrome / Edge / Brave and go to <code style={{ background: 'rgba(215,232,92,0.15)', color: '#d7e85c', padding: '2px 6px', borderRadius: '4px' }}>chrome://extensions</code></li>
                <li>Turn ON <strong>Developer mode</strong> (top-right toggle).</li>
                <li>Click <strong>Load unpacked</strong> (top-left button).</li>
                <li>Select the <code style={{ color: '#ffffff' }}>skim-app\extension</code> folder in your project directory.</li>
              </ol>
            </div>
            <div style={{ fontSize: '12.5px', color: 'rgba(239,233,216,0.7)', textAlign: 'center' }}>
              ✓ Automatically detects Terms of Service pages on any website &amp; shows the floating badge.
            </div>
          </div>
        )}
      </div>
    </div>
  )
}