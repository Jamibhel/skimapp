'use client'

import { useCallback, useRef, useState } from 'react'

const LOADING_MESSAGES = [
  'Reading the document…',
  'Analyzing clauses from your perspective…',
  'Checking for one-sided terms and auto-renewals…',
  'Connecting source citations to original text…',
  'Writing the plain-language summary…',
]

const ROLE_OPTIONS = [
  { id: 'neutral', label: 'Neutral / General', icon: '⚖️' },
  { id: 'tenant', label: 'Tenant / Renter', icon: '🏠' },
  { id: 'employee', label: 'Employee / Worker', icon: '💼' },
  { id: 'freelancer', label: 'Freelancer / Contractor', icon: '💻' },
  { id: 'buyer', label: 'Buyer / Consumer', icon: '🛒' },
]

export default function ToolWorkspace({ tool }) {
  const [stage, setStage] = useState('idle')
  const [loadingMsg, setLoadingMsg] = useState(LOADING_MESSAGES[0])
  const [errorMsg, setErrorMsg] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const [selectedRole, setSelectedRole] = useState(tool?.defaultRole || 'neutral')
  const [rawText, setRawText] = useState('')
  const [activeSnippet, setActiveSnippet] = useState(null)
  const [mobileTab, setMobileTab] = useState('analysis')
  const [copyToast, setCopyToast] = useState(false)

  const [qaQuestion, setQaQuestion] = useState('')
  const [qaLoading, setQaLoading] = useState(false)
  const [qaThread, setQaThread] = useState([])

  const fileInputRef = useRef(null)
  const msgIntervalRef = useRef(null)
  const docViewerRef = useRef(null)

  const resetToIdle = () => {
    if (fileInputRef.current) fileInputRef.current.value = ''
    setErrorMsg('')
    setAnalysis(null)
    setRawText('')
    setActiveSnippet(null)
    setQaThread([])
    setStage('idle')
  }

  const startLoadingMessages = () => {
    let i = 0
    setLoadingMsg(LOADING_MESSAGES[0])
    msgIntervalRef.current = setInterval(() => {
      i = (i + 1) % LOADING_MESSAGES.length
      setLoadingMsg(LOADING_MESSAGES[i])
    }, 1600)
  }

  const stopLoadingMessages = () => {
    if (msgIntervalRef.current) clearInterval(msgIntervalRef.current)
  }

  const extractPdfText = async (file) => {
    const pdfjsLib = window.pdfjsLib
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'
    const buffer = await file.arrayBuffer()
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
    let fullText = ''
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const content = await page.getTextContent()
      fullText += content.items.map((it) => it.str).join(' ') + '\n\n'
    }
    return fullText
  }

  const extractDocxText = async (file) => {
    const buffer = await file.arrayBuffer()
    const result = await window.mammoth.extractRawText({ arrayBuffer: buffer })
    return result.value
  }

  const extractText = async (file) => {
    const name = file.name.toLowerCase()
    if (name.endsWith('.txt')) return await file.text()
    if (name.endsWith('.pdf')) return await extractPdfText(file)
    if (name.endsWith('.docx')) return await extractDocxText(file)
    throw new Error('Unsupported file type. Please upload a PDF, DOCX, or TXT file.')
  }

  const analyzeDocument = async (text, role) => {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, role }),
    })
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      throw new Error(
        body.error || 'The analysis service had trouble with that request. Please try again in a moment.'
      )
    }
    return await res.json()
  }

  const handleFile = useCallback(async (file, roleOverride) => {
    setStage('loading')
    startLoadingMessages()
    try {
      const text = await extractText(file)
      if (!text || text.trim().length < 25) {
        throw new Error(
          "Couldn't find readable text in that file — if it's a scanned document, it may be an image rather than selectable text."
        )
      }
      setRawText(text)
      const roleToUse = roleOverride || selectedRole
      const result = await analyzeDocument(text, roleToUse)
      stopLoadingMessages()
      setAnalysis(result)
      setStage('results')
    } catch (err) {
      stopLoadingMessages()
      setErrorMsg(err.message || 'Something went wrong reading that file. Try again, or try a different file.')
      setStage('error')
    }
  }, [selectedRole])

  const onDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }

  const onFileInputChange = (e) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }

  const reanalyzeWithRole = async (newRole) => {
    if (!rawText || stage === 'loading') return
    setSelectedRole(newRole)
    setStage('loading')
    startLoadingMessages()
    try {
      const result = await analyzeDocument(rawText, newRole)
      stopLoadingMessages()
      setAnalysis(result)
      setStage('results')
    } catch (err) {
      stopLoadingMessages()
      setErrorMsg(err.message || 'Failed to re-analyze document.')
      setStage('error')
    }
  }

  const jumpToClause = (snippet) => {
    if (!snippet) return
    setActiveSnippet(snippet)
    setMobileTab('document')

    setTimeout(() => {
      if (!docViewerRef.current) return
      const elements = docViewerRef.current.querySelectorAll('.doc-paragraph')
      const cleanSnippet = snippet.toLowerCase().replace(/[^\w\s]/gi, '').slice(0, 30)

      for (const el of elements) {
        const text = el.textContent.toLowerCase().replace(/[^\w\s]/gi, '')
        if (text.includes(cleanSnippet)) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' })
          el.classList.add('pulse-match')
          setTimeout(() => el.classList.remove('pulse-match'), 2800)
          break
        }
      }
    }, 150)
  }

  const handleAskQuestion = async (e) => {
    e.preventDefault()
    if (!qaQuestion.trim() || qaLoading || !rawText) return

    const userQ = qaQuestion.trim()
    setQaQuestion('')
    setQaLoading(true)

    setQaThread((prev) => [...prev, { role: 'user', text: userQ }])

    try {
      const res = await fetch('/api/qa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: rawText, question: userQ }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to answer question.')

      setQaThread((prev) => [...prev, { role: 'assistant', text: data.answer }])
    } catch (err) {
      setQaThread((prev) => [
        ...prev,
        { role: 'assistant', text: `Sorry, couldn't get an answer: ${err.message}` },
      ])
    } finally {
      setQaLoading(false)
    }
  }

  const copySummaryReport = () => {
    if (!analysis) return
    let text = `📄 SKIM ANALYSIS: ${analysis.documentType || tool?.name || 'Legal Document'}\n`
    text += `Parties: ${analysis.parties || 'N/A'}\n`
    text += `Summary: ${analysis.summary}\n\n`
    text += `KEY POINTS:\n`
    analysis.keyPoints?.forEach((kp, i) => {
      text += `${i + 1}. ${kp.label}: ${kp.detail}\n`
    })
    text += `\nRISK FLAGS:\n`
    analysis.flags?.forEach((f, i) => {
      text += `[${f.severity.toUpperCase()}] ${f.title} — ${f.explanation}\n`
    })
    navigator.clipboard.writeText(text)
    setCopyToast(true)
    setTimeout(() => setCopyToast(false), 2400)
  }

  const severityRank = (sev) => (sev === 'high' ? 0 : sev === 'medium' ? 1 : 2)

  const paragraphs = rawText
    ? rawText
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean)
    : []

  return (
    <div className="tool-workspace">
      {stage === 'idle' && (
        <main className="stage stage-idle">
          <div className="hero-container">
            <h1 className="hero-title">{tool?.h1 || 'Legal Contract Analyzer'}</h1>
            <p className="hero-sub">{tool?.tagline || 'Extract what matters and spot one-sided risks in seconds.'}</p>
          </div>

          <div className="role-selector-card">
            <div className="role-label">Reviewing Lens:</div>
            <div className="role-pills">
              {ROLE_OPTIONS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`role-pill ${selectedRole === r.id ? 'active' : ''}`}
                  onClick={() => setSelectedRole(r.id)}
                >
                  <span className="role-icon">{r.icon}</span>
                  <span>{r.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div
            className={`dropzone ${dragOver ? 'drag-over' : ''}`}
            tabIndex={0}
            role="button"
            aria-label="Upload document"
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                fileInputRef.current?.click()
              }
            }}
            onDragOver={(e) => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={(e) => {
              e.preventDefault()
              setDragOver(false)
            }}
            onDrop={onDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt"
              hidden
              onChange={onFileInputChange}
            />
            <div className="dropzone-icon">
              <svg
                width="36"
                height="36"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 3v12" />
                <path d="M7 8l5-5 5 5" />
                <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
              </svg>
            </div>
            <div className="dropzone-text">
              Drop {tool?.documentTypeName || 'document'} here, or <span className="link-text">browse files</span>
            </div>
            <div className="dropzone-hint">PDF · DOCX · TXT (client-side privacy extraction)</div>
          </div>

          <div className="privacy-badge">
            <span className="shield-icon">🔒</span>
            <span>100% Free &amp; Private. Processed locally in your browser memory.</span>
          </div>
        </main>
      )}

      {stage === 'loading' && (
        <main className="stage stage-loading">
          <div className="scan-doc">
            <div className="scan-lines">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="line" />
              ))}
            </div>
            <div className="scan-bar" />
          </div>
          <div className="loading-status">{loadingMsg}</div>
        </main>
      )}

      {stage === 'error' && (
        <main className="stage stage-error">
          <div className="error-card">
            <div className="error-icon">⚠️</div>
            <div className="error-title">Couldn&apos;t analyze that document</div>
            <div className="error-message">{errorMsg}</div>
            <button className="btn-primary" onClick={resetToIdle}>
              Try another file
            </button>
          </div>
        </main>
      )}

      {stage === 'results' && analysis && (
        <main className="stage stage-results">
          <div className="results-top-bar-action">
            <button className="btn-icon" onClick={copySummaryReport}>
              {copyToast ? '✓ Copied!' : '📋 Copy Report'}
            </button>
            <button className="btn-secondary" onClick={resetToIdle}>
              + Upload Another
            </button>
          </div>

          {/* Mobile Tab Segment Controller */}
          <div className="mobile-nav-bar">
            <button
              className={`mobile-tab-btn ${mobileTab === 'analysis' ? 'active' : ''}`}
              onClick={() => setMobileTab('analysis')}
            >
              📊 Analysis &amp; Risks
            </button>
            <button
              className={`mobile-tab-btn ${mobileTab === 'document' ? 'active' : ''}`}
              onClick={() => setMobileTab('document')}
            >
              📄 Original Doc
            </button>
            <button
              className={`mobile-tab-btn ${mobileTab === 'qa' ? 'active' : ''}`}
              onClick={() => setMobileTab('qa')}
            >
              💬 Ask Q&amp;A
            </button>
          </div>

          {/* Analysis Header */}
          <div className="results-header-card">
            <div className="results-header-meta">
              <div className="doc-type-badge">{analysis.documentType || tool?.name || 'Contract'}</div>
              {analysis.parties && <div className="doc-parties-tag">{analysis.parties}</div>}
              {analysis.isTruncated && (
                <div className="truncation-alert">⚡ First 40k chars analyzed</div>
              )}
            </div>
            <h2 className="doc-summary">{analysis.summary}</h2>

            <div className="perspective-bar">
              <span className="perspective-label">LENS:</span>
              <div className="perspective-chips">
                {ROLE_OPTIONS.map((r) => (
                  <button
                    key={r.id}
                    className={`chip-btn ${selectedRole === r.id ? 'active' : ''}`}
                    onClick={() => reanalyzeWithRole(r.id)}
                  >
                    {r.icon} {r.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Dual Workspace Layout */}
          <div className="workspace-container">
            {/* Left Pane: Original Document Viewer */}
            <section
              className={`workspace-pane doc-viewer-pane ${mobileTab === 'document' ? 'mobile-visible' : 'mobile-hidden'}`}
              ref={docViewerRef}
            >
              <div className="pane-header">
                <span className="pane-title">Original Document</span>
                <span className="pane-hint">Click any risk flag on the right to jump to source</span>
              </div>
              <div className="doc-scroll-area">
                {paragraphs.map((para, idx) => {
                  const isMatch =
                    activeSnippet &&
                    para.toLowerCase().includes(activeSnippet.toLowerCase().slice(0, 25))
                  return (
                    <div
                      key={idx}
                      className={`doc-paragraph ${isMatch ? 'active-highlight' : ''}`}
                    >
                      <span className="para-number">{idx + 1}</span>
                      <p className="para-content">{para}</p>
                    </div>
                  )
                })}
              </div>
            </section>

            {/* Right Pane: Analysis & Risk Flags */}
            <section
              className={`workspace-pane analysis-pane ${mobileTab === 'analysis' ? 'mobile-visible' : 'mobile-hidden'}`}
            >
              <div className="analysis-scroll-area">
                <div className="panel risk-panel">
                  <div className="panel-header-row">
                    <h3 className="panel-title">⚠️ Worth a second look</h3>
                    <span className="flag-count-pill">{analysis.flags?.length || 0} flags</span>
                  </div>

                  <div className="flags-list">
                    {(!analysis.flags || analysis.flags.length === 0) && (
                      <div className="no-flags">No significant risks or unusual traps detected.</div>
                    )}
                    {(analysis.flags || [])
                      .slice()
                      .sort((a, b) => severityRank(a.severity) - severityRank(b.severity))
                      .map((flag, i) => (
                        <div
                          key={i}
                          className="flag-card"
                          data-severity={flag.severity || 'low'}
                          onClick={() => jumpToClause(flag.sourceSnippet)}
                        >
                          <div className="flag-top">
                            <span className="flag-pill">{(flag.severity || 'low').toUpperCase()} RISK</span>
                            <span className="flag-title">{flag.title}</span>
                          </div>
                          <p className="flag-explanation">{flag.explanation}</p>

                          {flag.recommendation && (
                            <div className="flag-recommendation">
                              <span className="rec-label">Ask Counterparty:</span> {flag.recommendation}
                            </div>
                          )}

                          {flag.sourceSnippet && (
                            <div className="flag-jump-trigger">
                              <span>📍 Jump to clause excerpt</span>
                              <span className="jump-arrow">→</span>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </div>

                <div className="panel key-points-panel">
                  <h3 className="panel-title">📋 What you&apos;re agreeing to</h3>
                  <ul className="key-points-list">
                    {(analysis.keyPoints || []).map((kp, i) => (
                      <li
                        key={i}
                        className="key-point-item"
                        onClick={() => jumpToClause(kp.sourceSnippet)}
                      >
                        <div className="kp-header">
                          <span className="kp-label">{kp.label}</span>
                          {kp.sourceSnippet && <span className="kp-jump-hint">View citation ↗</span>}
                        </div>
                        <span className="kp-detail">{kp.detail}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* Q&A Pane */}
            <section
              className={`workspace-pane qa-pane ${mobileTab === 'qa' ? 'mobile-visible' : 'mobile-hidden'}`}
            >
              <div className="pane-header">
                <span className="pane-title">💬 Ask Skim About This Document</span>
                <span className="pane-hint">Grounded strictly in your uploaded document</span>
              </div>

              <div className="qa-chat-box">
                <div className="qa-messages-list">
                  {qaThread.length === 0 && (
                    <div className="qa-empty-state">
                      <p>Ask anything specific about this agreement:</p>
                    </div>
                  )}

                  {qaThread.map((msg, i) => (
                    <div key={i} className={`qa-msg ${msg.role}`}>
                      <div className="qa-msg-bubble">{msg.text}</div>
                    </div>
                  ))}

                  {qaLoading && (
                    <div className="qa-msg assistant">
                      <div className="qa-msg-bubble loading-dots">Skim is reading…</div>
                    </div>
                  )}
                </div>

                <form onSubmit={handleAskQuestion} className="qa-input-form">
                  <input
                    type="text"
                    placeholder="e.g. Can I terminate with 30 days notice?"
                    value={qaQuestion}
                    onChange={(e) => setQaQuestion(e.target.value)}
                    className="qa-input"
                    disabled={qaLoading}
                  />
                  <button type="submit" className="btn-qa-send" disabled={qaLoading || !qaQuestion.trim()}>
                    Ask
                  </button>
                </form>
              </div>
            </section>
          </div>
        </main>
      )}
    </div>
  )
}