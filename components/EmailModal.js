'use client'

import { useState } from 'react'

export default function EmailModal({ isOpen, onClose, emailDraft, docType }) {
  const [copied, setCopied] = useState(false)

  if (!isOpen) return null

  const handleCopy = () => {
    navigator.clipboard.writeText(emailDraft)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleMailto = () => {
    const subject = encodeURIComponent(`Proposed Adjustments: ${docType || 'Contract Terms'}`)
    const body = encodeURIComponent(emailDraft)
    window.location.href = `mailto:?subject=${subject}&body=${body}`
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: '600px' }} onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Close modal">
          ✕
        </button>

        <div className="modal-header">
          <div className="bookmarklet-header-badge">⚡ 1-Click Negotiation Assistant</div>
          <h2 className="modal-title">Counter-Proposal Email Draft</h2>
          <p className="modal-sub">
            Send this politely worded email draft to your landlord, vendor, or counterparty to request removing high-risk terms before signing!
          </p>
        </div>

        <div className="email-draft-box">
          <textarea
            readOnly
            className="email-draft-textarea"
            value={emailDraft}
            rows={10}
          />
        </div>

        <div className="modal-actions-row" style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
          <button type="button" className="btn-secondary" style={{ flex: 1 }} onClick={handleCopy}>
            {copied ? '✓ Copied to Clipboard!' : '📋 Copy Email Text'}
          </button>
          <button type="button" className="btn-primary" style={{ flex: 1 }} onClick={handleMailto}>
            ✉️ Open Mail App
          </button>
        </div>
      </div>
    </div>
  )
}
