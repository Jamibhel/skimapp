'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'

function ScanInner() {
  const searchParams = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [analysis, setAnalysis] = useState(null)
  const [error, setError] = useState(null)
  const [role, setRole] = useState('neutral')
  const [documentText, setDocumentText] = useState('')
  const [sourceHost, setSourceHost] = useState('')

  useEffect(() => {
    // The words come after the #, which browsers never send to the server. Older bookmarks still use ?text=.
    const hash = new URLSearchParams(location.hash.slice(1))
    const rawText = hash.get('text') || searchParams.get('text') || ''
    const host = hash.get('src') || searchParams.get('src') || 'Web Document'
    setSourceHost(host)
    setDocumentText(rawText)

    if (!rawText || rawText.trim().length < 20) {
      setLoading(false)
      setError('No readable text was passed from the active webpage.')
      return
    }

    runScan(rawText, 'neutral')
  }, [searchParams])

  const runScan = async (textToScan, selectedRole) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToScan, role: selectedRole }),
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.error || `HTTP ${res.status}: Scan failed`)
      }

      const data = await res.json()
      setAnalysis(data)
    } catch (err) {
      setError(err.message || 'Failed to analyze document.')
    } finally {
      setLoading(false)
    }
  }

  const handleRoleChange = (newRole) => {
    setRole(newRole)
    if (documentText) runScan(documentText, newRole)
  }

  const flags = analysis?.flags || []
  const highFlags = flags.filter((f) => f.severity === 'high')
  const safetyScore = Math.max(15, 100 - (highFlags.length * 25 + (flags.length - highFlags.length) * 10))

  return (
    <div className="companion-container">
      <header className="companion-header">
        <div className="companion-brand">
          <span className="brand-dot"></span>
          <strong>⚡ Skim Live Review</strong>
        </div>
        <div className="companion-source-pill" title={sourceHost}>
          🌐 {sourceHost.replace('https://', '').replace('http://', '').slice(0, 22)}
        </div>
      </header>

      <div className="companion-role-bar">
        <span style={{ fontSize: '11px', color: 'rgba(239,233,216,0.6)', fontWeight: 600 }}>LENS:</span>
        <div className="companion-role-buttons">
          {['neutral', 'buyer', 'vendor'].map((r) => (
            <button
              key={r}
              type="button"
              className={`companion-role-btn ${role === r ? 'active' : ''}`}
              onClick={() => handleRoleChange(r)}
            >
              {r === 'neutral' ? 'Neutral' : r === 'buyer' ? 'Consumer' : 'Vendor'}
            </button>
          ))}
        </div>
      </div>

      <div className="companion-body">
        {loading && (
          <div className="companion-loading">
            <div className="companion-spinner"></div>
            <div style={{ fontWeight: 700, fontSize: '15px', color: '#ffffff', marginBottom: '4px' }}>
              Scanning Document Fine Print…
            </div>
            <div style={{ fontSize: '12.5px', color: 'rgba(239,233,216,0.7)' }}>
              Checking auto-renewals, hidden fees &amp; liability traps
            </div>
          </div>
        )}

        {error && (
          <div className="companion-card" style={{ borderColor: 'rgba(232, 96, 76, 0.4)' }}>
            <div style={{ color: '#e8604c', fontWeight: 700, marginBottom: '6px' }}>⚠️ Scan Notice</div>
            <div style={{ fontSize: '13px', color: 'rgba(239,233,216,0.9)', marginBottom: '14px' }}>{error}</div>
            <a href="/" target="_blank" className="btn-primary" style={{ display: 'inline-block', textAlign: 'center' }}>
              Open Skim Upload Studio ↗
            </a>
          </div>
        )}

        {!loading && !error && analysis && (
          <>
            <div className="companion-score-banner">
              <div>
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'rgba(239,233,216,0.6)' }}>
                  Document Rating
                </div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#ffffff' }}>
                  {analysis.documentType || 'Terms & Conditions'}
                </div>
              </div>
              <div className="companion-score-num">
                {safetyScore}
                <span style={{ fontSize: '15px', color: 'rgba(239,233,216,0.4)', fontWeight: 500 }}>/100</span>
              </div>
            </div>

            <div className="companion-card">
              <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: '#d7e85c', marginBottom: '4px' }}>
                Executive Summary
              </div>
              <p style={{ margin: 0, fontSize: '13px', lineHeight: '1.5', color: 'rgba(239,233,216,0.95)' }}>
                {analysis.summary}
              </p>
              {analysis.parties && (
                <div style={{ fontSize: '11.5px', color: 'rgba(239,233,216,0.6)', marginTop: '8px' }}>
                  👥 {analysis.parties}
                </div>
              )}
            </div>

            <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#ffffff', marginTop: '4px' }}>
              ⚠️ Detected Risk Traps ({flags.length})
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {flags.map((flag, idx) => (
                <div key={idx} className="companion-flag-item">
                  <div className="companion-flag-header">
                    <span className={`companion-pill companion-pill-${flag.severity || 'low'}`}>
                      {(flag.severity || 'low').toUpperCase()}
                    </span>
                    <strong style={{ fontSize: '13.5px', color: '#ffffff' }}>{flag.title}</strong>
                  </div>
                  <p style={{ margin: 0, fontSize: '12.5px', color: 'rgba(239,233,216,0.85)', lineHeight: '1.45' }}>
                    {flag.explanation}
                  </p>
                  {flag.sourceSnippet && (
                    <blockquote className="companion-quote">
                      &ldquo;{flag.sourceSnippet}&rdquo;
                    </blockquote>
                  )}
                  {flag.recommendation && (
                    <div className="companion-rec">
                      💡 <strong>Advice:</strong> {flag.recommendation}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {analysis.actionableChecklist && analysis.actionableChecklist.length > 0 && (
              <div className="companion-card" style={{ marginTop: '6px' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: '#d7e85c', marginBottom: '8px' }}>
                  Actionable Checklist Before Agreeing
                </div>
                <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12.5px' }}>
                  {analysis.actionableChecklist.map((item, idx) => (
                    <li key={idx} style={{ color: 'rgba(239,233,216,0.9)' }}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default function ScanPage() {
  return (
    <Suspense fallback={<div style={{ padding: '20px', color: '#fff' }}>Loading scanner...</div>}>
      <ScanInner />
    </Suspense>
  )
}
