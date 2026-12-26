'use client'

import { useEffect, useRef, useState } from 'react'
import AddDocument from './AddDocument'
import EmailModal from './EmailModal'
import { CopyButton, Deadline, ErrorCard, Loading, RolePicker } from './parts'
import { post } from '@/lib/client'
import { LANGUAGES, PLACES, ROLES } from '@/lib/options'
import { saveItem } from '@/lib/firebase'

const LOADING = ['Reading the contract…', 'Looking for one-sided terms…', 'Checking renewals, fees and dates…', 'Writing it up in plain words…']
const severityRank = (sev) => (sev === 'high' ? 0 : sev === 'medium' ? 1 : 2)

function report(a) {
  return [
    `SKIM REVIEW: ${a.documentType || 'Contract'}`,
    a.parties ? `Parties: ${a.parties}` : null,
    `Summary: ${a.summary}`,
    '',
    'KEY POINTS',
    ...(a.keyPoints || []).map((k, i) => `${i + 1}. ${k.label}: ${k.detail}`),
    '',
    'WATCH OUT FOR',
    ...(a.flags || []).map((f) => `[${(f.severity || 'low').toUpperCase()}] ${f.title}: ${f.explanation}`),
  ].filter((line) => typeof line === 'string').join('\n')
}

// Remembers the language and local rules on this device.
function useSaved(key, fallback, options) {
  const [value, setValue] = useState(fallback)
  useEffect(() => {
    const saved = localStorage.getItem(key)
    if (options.includes(saved)) setValue(saved)
  }, [])
  return [value, (next) => { setValue(next); localStorage.setItem(key, next) }]
}

// The whole review of one contract, from adding it to asking questions about it.
export default function Reviewer({ children, defaultRole = 'neutral', privacy, user, opened, onStage }) {
  const [stage, setStage] = useState('idle') // idle | loading | error | results
  const [error, setError] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [text, setText] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState(defaultRole)
  const [language, setLanguage] = useSaved('skim-language', 'English', LANGUAGES)
  const [place, setPlace] = useSaved('skim-place', 'none', PLACES.map((p) => p.id))
  const [saved, setSaved] = useState('')
  const [emailOpen, setEmailOpen] = useState(false)
  const [mobileTab, setMobileTab] = useState('analysis') // analysis | document | qa
  const [activeSnippet, setActiveSnippet] = useState(null)
  const [qaQuestion, setQaQuestion] = useState('')
  const [qaLoading, setQaLoading] = useState(false)
  const [qaThread, setQaThread] = useState([])
  const docViewerRef = useRef(null)

  useEffect(() => { onStage?.(stage) }, [stage])

  const show = (result) => {
    setAnalysis(result)
    setActiveSnippet(null)
    setMobileTab('analysis')
    setStage('results')
    window.scrollTo(0, 0)
  }

  // A review opened from the vault.
  useEffect(() => {
    if (!opened) return
    setText(opened.data.text)
    setName(opened.name)
    setRole(opened.data.role)
    setQaThread([])
    setSaved('saved')
    show(opened.data.analysis)
  }, [opened])

  const review = async (doc, as = role) => {
    setStage('loading')
    try {
      const result = await post('/api/analyze', { text: doc, role: as, language, place })
      setSaved('')
      show(result)
    } catch (err) {
      setError(err.message)
      setStage('error')
    }
  }

  const reset = () => {
    setAnalysis(null)
    setText('')
    setQaThread([])
    setStage('idle')
  }

  const save = async () => {
    setSaved('saving')
    try {
      await saveItem('reviews', name || analysis.documentType || 'Contract', { analysis, text, role })
      setSaved('saved')
    } catch {
      setSaved('failed')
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
    const question = qaQuestion.trim()
    if (!question || qaLoading) return
    setQaQuestion('')
    setQaLoading(true)
    setQaThread((old) => [...old, { role: 'user', text: question }])
    let answer
    try {
      answer = (await post('/api/qa', { text, question })).answer
    } catch (err) {
      answer = err.message
    }
    setQaThread((old) => [...old, { role: 'assistant', text: answer }])
    setQaLoading(false)
  }

  if (stage === 'loading') return <Loading messages={LOADING} />
  if (stage === 'error') return <ErrorCard message={error} onRetry={() => review(text)} onReset={reset} />
  if (stage === 'idle') {
    return (
      <main className="stage stage-idle">
        {children}
        <AddDocument onText={(doc, from) => { setText(doc); setName(from); review(doc) }} />
        <p className="privacy-badge">🔒 {privacy}</p>
        <RolePicker role={role} onChange={setRole} />
        <div className="review-options">
          <label>
            Explain it in
            <select value={language} onChange={(e) => setLanguage(e.target.value)}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</select>
          </label>
          <label>
            Compare with the law in
            <select value={place} onChange={(e) => setPlace(e.target.value)}>{PLACES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>
          </label>
        </div>
      </main>
    )
  }

  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)

  return (
    <>
        <main className="stage stage-results">
          <div className="results-top-bar-action">
            {analysis.counterProposalEmail && (
              <button type="button" className="btn-primary" onClick={() => setEmailOpen(true)}>Ask for changes</button>
            )}
            <CopyButton label="Copy report" text={() => report(analysis)} />
            {user && (
              <button type="button" className="btn-secondary" disabled={saved === 'saving' || saved === 'saved'} onClick={save}>
                {{ saving: 'Saving…', saved: 'Saved', failed: 'Not saved. Try again' }[saved] || 'Save to my vault'}
              </button>
            )}
            <button type="button" className="btn-secondary" onClick={reset}>New review</button>
          </div>

          {/* Mobile Tab Segment Controller */}
          <div className="mobile-nav-bar">
            <button
              className={`mobile-tab-btn ${mobileTab === 'analysis' ? 'active' : ''}`}
              onClick={() => setMobileTab('analysis')}
            >
              📊 Analysis & Risks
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
              💬 Ask Q&A
            </button>
          </div>

          {/* Analysis Header */}
          <div className="results-header-card">
            <div className="results-header-meta">
              <div className="doc-type-badge">{analysis.documentType || 'Contract'}</div>
              {analysis.parties && <div className="doc-parties-tag">{analysis.parties}</div>}
            </div>
            <h2 className="doc-summary">{analysis.summary}</h2>

            {/* Grade & Safety Score Banner & Premium Triggers */}
            {(analysis.letterGrade || analysis.safetyScore != null) && (
              <div className="grade-badge-container">
                {analysis.letterGrade && (
                  <div className={`grade-badge grade-${analysis.letterGrade.replace('+', 'plus')}`}>
                    {analysis.letterGrade}
                  </div>
                )}
                {analysis.safetyScore != null && (
                  <div className="safety-score-pill">
                    <span className="score-num">{analysis.safetyScore}/100</span>
                    <span className="score-label">Contract Safety Score</span>
                  </div>
                )}
              </div>
            )}

            <div className="perspective-bar">
              <span className="perspective-label">LENS:</span>
              <div className="perspective-chips">
                {ROLES.map((r) => (
                  <button
                    key={r.id}
                    className={`chip-btn ${role === r.id ? 'active' : ''}`}
                    onClick={() => { setRole(r.id); review(text, r.id) }}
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
                <span className="pane-hint">Tap any risk to see where it comes from</span>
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
                {/* Risk Flags Panel */}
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

                          {flag.suggestedWording && (
                            <div className="flag-wording">
                              <span className="rec-label">Fairer wording:</span>
                              <p dir="auto">{flag.suggestedWording}</p>
                              <CopyButton label="Copy wording" text={flag.suggestedWording} />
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

                {/* Key Points Panel */}
                <div className="panel key-points-panel">
                  <h3 className="panel-title">📋 What you&apos;re agreeing to</h3>
                  <ul className="key-points-list">
                    {(!analysis.keyPoints || analysis.keyPoints.length === 0) && (
                      <li className="no-flags">No specific terms extracted.</li>
                    )}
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

                {analysis.rules?.length > 0 && (
                  <div className="panel">
                    <h3 className="panel-title">Compared with local law</h3>
                    {analysis.rules.map((r) => (
                      <div key={r.id} className="info-card">
                        <strong>{r.law}</strong>
                        <p>{r.text}</p>
                        <p dir="auto">{r.finding}</p>
                        <a href={r.url} target="_blank" rel="noopener noreferrer">Read the source</a>
                      </div>
                    ))}
                    {analysis.ruleNotes.map((note) => <p key={note} className="panel-note">{note}</p>)}
                    <p className="panel-note">
                      Rules last checked {new Date(`${analysis.rulesChecked}T12:00`).toLocaleDateString(undefined, { dateStyle: 'long' })}. For anything important, ask a lawyer.
                    </p>
                  </div>
                )}

                {analysis.deadlines?.length > 0 && (
                  <div className="panel">
                    <h3 className="panel-title">Dates to remember</h3>
                    <p className="panel-note">Check each date against the contract before you rely on it.</p>
                    {analysis.deadlines.map((d, i) => <Deadline key={i} title={d.title} note={d.timing} date={d.date} />)}
                  </div>
                )}

                {/* Actionable Checklist */}
                {analysis.actionableChecklist && analysis.actionableChecklist.length > 0 && (
                  <div className="panel checklist-panel">
                    <h3 className="panel-title">✅ Before you sign</h3>
                    <ul className="checklist">
                      {analysis.actionableChecklist.map((item, idx) => (
                        <li key={idx} className="checklist-item">
                          <span className="check-bullet">👉</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>

            {/* Q&A Follow-up Pane (Visible on desktop below or via mobile tab) */}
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
                      <div className="qa-suggestions">
                        <button
                          type="button"
                          className="suggestion-pill"
                          onClick={() => setQaQuestion('What happens if I terminate early?')}
                        >
                          &quot;What happens if I terminate early?&quot;
                        </button>
                        <button
                          type="button"
                          className="suggestion-pill"
                          onClick={() => setQaQuestion('What are the auto-renewal terms?')}
                        >
                          &quot;What are the auto-renewal terms?&quot;
                        </button>
                        <button
                          type="button"
                          className="suggestion-pill"
                          onClick={() => setQaQuestion('Are there any hidden fees or penalties?')}
                        >
                          &quot;Are there any hidden fees or penalties?&quot;
                        </button>
                      </div>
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
                    placeholder="e.g. Can the landlord enter without 24h notice?"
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

          <footer className="disclaimer-footer">
            <p className="disclaimer">
              ⚖️ Skim provides plain-language summaries and risk extraction, not formal legal advice. For high-stakes
              agreements, always consult a qualified attorney.
            </p>
          </footer>
        </main>
      <EmailModal isOpen={emailOpen} onClose={() => setEmailOpen(false)} emailDraft={analysis.counterProposalEmail} docType={analysis.documentType} />
    </>
  )
}
