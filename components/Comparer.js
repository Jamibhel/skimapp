'use client'

import { useEffect, useRef, useState } from 'react'
import { Deadline, ErrorCard, Loading, RolePicker } from './parts'
import { post } from '@/lib/client'
import { ACCEPT, readDocument } from '@/lib/read-document'
import { saveItem } from '@/lib/firebase'

const LOADING = ['Reading both versions…', 'Finding what changed…', 'Working out who the changes help…']
const EMPTY = { name: '', text: '' }

export default function Comparer({ privacy, user, opened, onStage }) {
  const [stage, setStage] = useState('idle') // idle | loading | error | results
  const [error, setError] = useState('')
  const [reading, setReading] = useState('')
  const [comparison, setComparison] = useState(null)
  const [role, setRole] = useState('neutral')
  const [saved, setSaved] = useState('')
  const [draftA, setDraftA] = useState(EMPTY)
  const [draftB, setDraftB] = useState(EMPTY)
  const inputA = useRef(null)
  const inputB = useRef(null)

  useEffect(() => { onStage?.(stage) }, [stage])

  // A comparison opened from the vault.
  useEffect(() => {
    if (!opened) return
    setComparison(opened.data.comparison)
    setRole(opened.data.role)
    setSaved('saved')
    setStage('results')
  }, [opened])

  const addDraft = async (file, setDraft) => {
    setError('')
    setReading('Opening your file…')
    try {
      setDraft({ name: file.name, text: await readDocument(file, setReading) })
    } catch (err) {
      setError(err.message)
    }
    setReading('')
  }

  const compare = async () => {
    setError('')
    setStage('loading')
    try {
      setComparison(await post('/api/compare', { textA: draftA.text, textB: draftB.text, role }))
      setSaved('')
      setStage('results')
      window.scrollTo(0, 0)
    } catch (err) {
      setError(err.message)
      setStage('error')
    }
  }

  const reset = () => {
    setComparison(null)
    setError('')
    setDraftA(EMPTY)
    setDraftB(EMPTY)
    setStage('idle')
  }

  const save = async () => {
    setSaved('saving')
    try {
      await saveItem('comparisons', `${draftA.name} and ${draftB.name}`, { comparison, role })
      setSaved('saved')
    } catch {
      setSaved('failed')
    }
  }

  if (stage === 'loading') return <Loading messages={LOADING} />
  if (stage === 'error') return <ErrorCard message={error} onRetry={compare} onReset={reset} />
  if (stage === 'idle') {
    return (
        <main className="stage stage-idle">
          <div className="hero-container">
            <h1 className="hero-title">
              Spot <span className="highlight-text">redline changes</span> &amp; risk shifts.
            </h1>
            <p className="hero-sub">
              Upload two versions of a contract to see added clauses, deleted protections, and altered liabilities side-by-side.
            </p>
          </div>

          <RolePicker role={role} onChange={setRole} />

          <div className="compare-boxes-grid">
            <div
              role="button"
              tabIndex={0}
              className={`compare-box ${draftA.text ? 'has-file' : ''}`}
              onClick={() => inputA.current?.click()}
              onKeyDown={(e) => e.key === 'Enter' && inputA.current?.click()}
            >
              <input
                ref={inputA}
                type="file"
                accept={ACCEPT}
                hidden
                onChange={(e) => e.target.files?.[0] && addDraft(e.target.files[0], setDraftA)}
              />
              <div className="compare-box-label">VERSION A (ORIGINAL DRAFT)</div>
              <div className="compare-box-title">
                {draftA.name ? `📄 ${draftA.name}` : '+ Upload Original Agreement'}
              </div>
              <div className="compare-box-hint">The baseline version you started with</div>
            </div>

            <div
              role="button"
              tabIndex={0}
              className={`compare-box ${draftB.text ? 'has-file' : ''}`}
              onClick={() => inputB.current?.click()}
              onKeyDown={(e) => e.key === 'Enter' && inputB.current?.click()}
            >
              <input
                ref={inputB}
                type="file"
                accept={ACCEPT}
                hidden
                onChange={(e) => e.target.files?.[0] && addDraft(e.target.files[0], setDraftB)}
              />
              <div className="compare-box-label">VERSION B (REVISED / REDLINE)</div>
              <div className="compare-box-title">
                {draftB.name ? `📄 ${draftB.name}` : '+ Upload Counterparty Redline'}
              </div>
              <div className="compare-box-hint">The modified draft from counterparty</div>
            </div>
          </div>

          <button
            type="button"
            className="btn-primary btn-compare-action"
            onClick={compare}
            disabled={Boolean(reading) || !draftA.text || !draftB.text}
          >
            ⚡ Compare Drafts &amp; Spot Redlines
          </button>
          {reading && <p className="add-status" role="status"><span className="spinner" />{reading}</p>}
          {error && <p className="add-error" role="alert">{error}</p>}
          <p className="privacy-badge">🔒 {privacy}</p>
        </main>
    )
  }

  return (
        <main className="stage stage-results comparison-results">
          <div className="results-top-bar-action">
            {user && (
              <button type="button" className="btn-secondary" disabled={saved === 'saving' || saved === 'saved'} onClick={save}>
                {{ saving: 'Saving…', saved: 'Saved', failed: 'Not saved. Try again' }[saved] || 'Save to my vault'}
              </button>
            )}
            <button type="button" className="btn-secondary" onClick={reset}>New comparison</button>
          </div>
          <div className="results-header-card">
            <div className="comparison-verdict-row">
              <span
                className={`risk-shift-badge ${
                  comparison.riskShift === 'improved'
                    ? 'badge-improved'
                    : comparison.riskShift === 'worsened'
                    ? 'badge-worsened'
                    : 'badge-neutral'
                }`}
              >
                {comparison.riskShift === 'improved'
                  ? '🟢 Risk Improved'
                  : comparison.riskShift === 'worsened'
                  ? '🔴 Risk Worsened for You'
                  : '⚖️ Neutral Redlines'}
              </span>
              <div className="doc-parties-tag">Comparison: Draft A vs Draft B</div>
            </div>
            <h2 className="doc-summary">{comparison.changeSummary}</h2>
            <p className="risk-shift-detail">{comparison.riskShiftExplanation}</p>

            {comparison.negotiationAdvice && (
              <div className="negotiation-banner">
                <strong>💡 Negotiation Strategy:</strong> {comparison.negotiationAdvice}
              </div>
            )}
          </div>

          {/* Comparison Cards Grid */}
          <div className="diff-sections-grid">
            {/* Added Clauses */}
            <div className="diff-card added-card">
              <h3 className="diff-card-title">➕ Added in Version B ({comparison.addedClauses?.length || 0})</h3>
              <div className="diff-list">
                {(!comparison.addedClauses || comparison.addedClauses.length === 0) && (
                  <div className="no-flags">No new clauses were introduced.</div>
                )}
                {(comparison.addedClauses || []).map((c, i) => (
                  <div key={i} className="diff-item added-item">
                    <div className="diff-item-top">
                      <span className="diff-item-title">{c.title}</span>
                      <span className="flag-pill">{(c.severity || 'low').toUpperCase()}</span>
                    </div>
                    <p className="diff-item-desc">{c.explanation}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Removed Clauses */}
            <div className="diff-card removed-card">
              <h3 className="diff-card-title">➖ Deleted Protections ({comparison.removedClauses?.length || 0})</h3>
              <div className="diff-list">
                {(!comparison.removedClauses || comparison.removedClauses.length === 0) && (
                  <div className="no-flags">No existing terms were deleted.</div>
                )}
                {(comparison.removedClauses || []).map((c, i) => (
                  <div key={i} className="diff-item removed-item">
                    <span className="diff-item-title">{c.title}</span>
                    <p className="diff-item-desc">{c.impact}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Altered Clauses */}
            <div className="diff-card altered-card full-span">
              <h3 className="diff-card-title">🔄 Modified Terms ({comparison.alteredClauses?.length || 0})</h3>
              <div className="diff-list">
                {(!comparison.alteredClauses || comparison.alteredClauses.length === 0) && (
                  <div className="no-flags">No wording alterations detected.</div>
                )}
                {(comparison.alteredClauses || []).map((c, i) => (
                  <div key={i} className="diff-item altered-item">
                    <div className="diff-item-top">
                      <span className="diff-item-title">{c.clauseName}</span>
                      <span className="flag-pill">{(c.severity || 'low').toUpperCase()}</span>
                    </div>
                    <div className="diff-side-by-side">
                      <div className="side-box side-a">
                        <span className="side-label">Version A:</span>
                        <p>{c.originalSummary}</p>
                      </div>
                      <div className="side-box side-b">
                        <span className="side-label">Version B (Revised):</span>
                        <p>{c.revisedSummary}</p>
                      </div>
                    </div>
                    <p className="diff-item-impact">
                      <strong>Impact:</strong> {c.impact}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Extracted Notice Deadlines */}
            {comparison.extractedDeadlines && comparison.extractedDeadlines.length > 0 && (
              <div className="diff-card calendar-card full-span">
                <h3 className="diff-card-title">📅 Extracted Notice Deadlines &amp; Milestones</h3>
                <div className="deadline-items-list">
                  {comparison.extractedDeadlines.map((d, i) => (
                    <Deadline key={i} title={d.title} note={d.description} date={d.date} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>
  )
}
