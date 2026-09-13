'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import AuthModal from '@/components/AuthModal'
import UserVaultDrawer from '@/components/UserVaultDrawer'
import BookmarkletModal from '@/components/BookmarkletModal'
import EmailModal from '@/components/EmailModal'

const LOADING_MESSAGES = [
  'Reading the document…',
  'Analyzing clauses from your perspective…',
  'Checking for one-sided terms and auto-renewals…',
  'Connecting source citations to original text…',
  'Writing the plain-language summary…',
]

const DIFF_LOADING_MESSAGES = [
  'Extracting text from both drafts…',
  'Comparing clauses and detecting redlines…',
  'Evaluating risk shift direction…',
  'Generating counter-negotiation guidance…',
]

const ROLE_OPTIONS = [
  { id: 'neutral', label: 'Neutral / General', icon: '⚖️' },
  { id: 'tenant', label: 'Tenant / Renter', icon: '🏠' },
  { id: 'employee', label: 'Employee / Worker', icon: '💼' },
  { id: 'freelancer', label: 'Freelancer / Contractor', icon: '💻' },
  { id: 'buyer', label: 'Buyer / Consumer', icon: '🛒' },
]

export default function Home() {
  const [appMode, setAppMode] = useState('single') // 'single' | 'compare'
  const [stage, setStage] = useState('idle') // idle | loading | error | results
  const [loadingMsg, setLoadingMsg] = useState(LOADING_MESSAGES[0])
  const [errorMsg, setErrorMsg] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [comparison, setComparison] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const [selectedRole, setSelectedRole] = useState('neutral')
  const [rawText, setRawText] = useState('')
  const [activeSnippet, setActiveSnippet] = useState(null)
  const [mobileTab, setMobileTab] = useState('analysis') // 'analysis' | 'document' | 'qa'
  const [copyToast, setCopyToast] = useState(false)

  // Supabase Auth & Vault state
  const [user, setUser] = useState(null)
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [isVaultOpen, setIsVaultOpen] = useState(false)
  const [isBookmarkletOpen, setIsBookmarkletOpen] = useState(false)
  const [isEmailOpen, setIsEmailOpen] = useState(false)

  // Compare mode draft states
  const [draftA, setDraftA] = useState({ name: '', text: '' })
  const [draftB, setDraftB] = useState({ name: '', text: '' })

  // Follow-up Q&A state
  const [qaQuestion, setQaQuestion] = useState('')
  const [qaLoading, setQaLoading] = useState(false)
  const [qaThread, setQaThread] = useState([])

  const downloadCalendarReminder = (titleOrObj, desc, dateStr) => {
    let title = 'Contract Milestone / Renewal'
    let note = ''
    let targetDate = ''

    if (typeof titleOrObj === 'object' && titleOrObj !== null) {
      title = titleOrObj.eventTitle || titleOrObj.title || title
      note = titleOrObj.note || titleOrObj.description || note
      targetDate = titleOrObj.reminderDate || titleOrObj.date || ''
    } else {
      title = titleOrObj || title
      note = desc || ''
      targetDate = dateStr || ''
    }

    const cleanDate = targetDate ? targetDate.replace(/-/g, '') : new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10).replace(/-/g, '')
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Skim Contract Companion//EN',
      'BEGIN:VEVENT',
      `SUMMARY:${title.replace(/\n/g, ' ')}`,
      `DESCRIPTION:${note.replace(/\n/g, '\\n')}`,
      `DTSTART;VALUE=DATE:${cleanDate}`,
      `DTEND;VALUE=DATE:${cleanDate}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n')

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_reminder.ics`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const fileInputRef = useRef(null)
  const fileInputARef = useRef(null)
  const fileInputBRef = useRef(null)
  const msgIntervalRef = useRef(null)
  const docViewerRef = useRef(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) setUser(data.user)
    })
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null)
    })
    return () => {
      authListener?.subscription?.unsubscribe()
    }
  }, [])

  const [savedStatus, setSavedStatus] = useState('idle') // 'idle' | 'saving' | 'saved'

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    setUser(null)
  }

  const saveReviewToVault = async (analysisData, text, role, docName) => {
    if (!user || !analysisData) return
    setSavedStatus('saving')
    try {
      const supabase = createClient()
      const { error } = await supabase.from('contract_reviews').insert({
        user_id: user.id,
        document_name: docName || analysisData.documentType || 'Document Review',
        document_type: analysisData.documentType || 'Contract',
        parties: analysisData.parties || '',
        summary: analysisData.summary || '',
        flags: analysisData.flags || [],
        key_points: analysisData.keyPoints || [],
        actionable_checklist: analysisData.actionableChecklist || [],
        raw_text: text || '',
        role_lens: role || 'neutral',
      })
      if (error) {
        console.error('Failed to save review to vault:', error)
        setSavedStatus('idle')
      } else {
        setSavedStatus('saved')
      }
    } catch (err) {
      console.error('Failed to save review to vault:', err)
      setSavedStatus('idle')
    }
  }

  const saveComparisonToVault = async (compData, nameA, nameB, role) => {
    if (!user || !compData) return
    setSavedStatus('saving')
    try {
      const supabase = createClient()
      const { error } = await supabase.from('contract_comparisons').insert({
        user_id: user.id,
        draft_a_name: nameA || 'Version A',
        draft_b_name: nameB || 'Version B',
        change_summary: compData.changeSummary || '',
        risk_shift: compData.riskShift || 'neutral',
        risk_shift_explanation: compData.riskShiftExplanation || '',
        comparison_data: compData,
        role_lens: role || 'neutral',
      })
      if (error) {
        console.error('Failed to save comparison to vault:', error)
        setSavedStatus('idle')
      } else {
        setSavedStatus('saved')
      }
    } catch (err) {
      console.error('Failed to save comparison to vault:', err)
      setSavedStatus('idle')
    }
  }

  const resetToIdle = () => {
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (fileInputARef.current) fileInputARef.current.value = ''
    if (fileInputBRef.current) fileInputBRef.current.value = ''
    setErrorMsg('')
    setAnalysis(null)
    setComparison(null)
    setRawText('')
    setDraftA({ name: '', text: '' })
    setDraftB({ name: '', text: '' })
    setActiveSnippet(null)
    setQaThread([])
    setStage('idle')
  }

  const startLoadingMessages = (isDiff = false) => {
    let i = 0
    const list = isDiff ? DIFF_LOADING_MESSAGES : LOADING_MESSAGES
    setLoadingMsg(list[0])
    msgIntervalRef.current = setInterval(() => {
      i = (i + 1) % list.length
      setLoadingMsg(list[i])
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
      saveReviewToVault(result, text, roleToUse, file.name)
    } catch (err) {
      stopLoadingMessages()
      setErrorMsg(err.message || 'Something went wrong reading that file. Try again, or try a different file.')
      setStage('error')
    }
  }, [selectedRole, user])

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
    let text = `📄 SKIM ANALYSIS: ${analysis.documentType || 'Legal Document'}\n`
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

  const handleDraftUpload = async (file, draftSlot) => {
    try {
      const text = await extractText(file)
      if (draftSlot === 'A') setDraftA({ name: file.name, text })
      if (draftSlot === 'B') setDraftB({ name: file.name, text })
    } catch (err) {
      alert(`Error reading file: ${err.message}`)
    }
  }

  const runComparison = async () => {
    if (!draftA.text || !draftB.text) {
      alert('Please upload both Draft A and Draft B to compare.')
      return
    }

    setStage('loading')
    startLoadingMessages(true)
    try {
      const res = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ textA: draftA.text, textB: draftB.text, role: selectedRole }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || 'Comparison engine encountered an issue.')
      }
      const data = await res.json()
      stopLoadingMessages()
      setComparison(data)
      setStage('results')
      saveComparisonToVault(data, draftA.name, draftB.name, selectedRole)
    } catch (err) {
      stopLoadingMessages()
      setErrorMsg(err.message || 'Failed to compare contract versions.')
      setStage('error')
    }
  }


  const severityRank = (sev) => (sev === 'high' ? 0 : sev === 'medium' ? 1 : 2)

  // Split raw text into clean readable paragraphs
  const paragraphs = rawText
    ? rawText
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean)
    : []

  return (
    <div className="app">
      <header className="topbar">
        <div className="logo-group">
          <div className="logo" onClick={resetToIdle} style={{ cursor: 'pointer' }}>
            Skim<span className="logo-dot">.</span>
          </div>
          <div className="tagline">reads the fine print</div>
        </div>

        {stage === 'idle' && (
          <div className="mode-toggle-pill">
            <button
              type="button"
              className={`mode-btn ${appMode === 'single' ? 'active' : ''}`}
              onClick={() => setAppMode('single')}
            >
              📄 Single Review
            </button>
            <button
              type="button"
              className={`mode-btn ${appMode === 'compare' ? 'active' : ''}`}
              onClick={() => setAppMode('compare')}
            >
              ⚖️ Compare Drafts (Diff)
            </button>
          </div>
        )}

        <div className="topbar-right-group">
          <button
            type="button"
            className="btn-web-scanner"
            onClick={() => setIsBookmarkletOpen(true)}
            title="Scan fine print on any website with 1 click"
          >
            ⚡ 1-Click Web Scanner
          </button>

          {stage === 'results' && (
            <div className="topbar-actions">
              {analysis && (
                <button className="btn-icon" onClick={copySummaryReport} title="Copy Summary Report">
                  {copyToast ? '✓ Copied!' : '📋 Copy Report'}
                </button>
              )}
              <button className="btn-secondary" onClick={resetToIdle}>
                + New Review
              </button>
            </div>
          )}

          {user ? (
            <div className="user-profile-capsule">
              <button
                type="button"
                className="btn-vault"
                onClick={() => setIsVaultOpen(true)}
                title="Open your saved contracts vault"
              >
                📁 My Vault
              </button>
              <div className="user-info-pill" title={user.email}>
                <span className="user-avatar-badge">👤</span>
                <span className="user-email-text">{user.email?.split('@')[0]}</span>
              </div>
              <button
                type="button"
                className="btn-signout"
                onClick={handleSignOut}
                title="Sign out of Skim"
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn-signin"
              onClick={() => setIsAuthOpen(true)}
            >
              🔒 Sign In / Vault
            </button>
          )}
        </div>
      </header>

      {stage === 'idle' && appMode === 'single' && (
        <main className="stage stage-idle">
          <div className="hero-container">
            <div
              className="hero-scanner-prompt"
              role="button"
              tabIndex={0}
              onClick={() => setIsBookmarkletOpen(true)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setIsBookmarkletOpen(true)}
            >
              <span className="scanner-badge">⚡ WEB SCANNER</span>
              <span>Want to scan fine print on any website with 1-click? Get the bookmarklet</span>
              <span className="scanner-arrow">→</span>
            </div>

            <h1 className="hero-title">
              Know what you&apos;re
              <br />
              <span className="highlight-text">agreeing to</span>, in seconds.
            </h1>
            <p className="hero-sub">
              Drop in a contract, lease, NDA, or terms of service. Skim extracts what matters, flags one-sided traps,
              and anchors citations to the original text.
            </p>
          </div>

          <div className="role-selector-card">
            <div className="role-label">Reviewing as:</div>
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
            aria-label="Upload a document to analyze"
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
              Drop contract here, or <span className="link-text">browse files</span>
            </div>
            <div className="dropzone-hint">PDF · DOCX · TXT (client-side privacy extraction)</div>
          </div>

          <div className="privacy-badge">
            <span className="shield-icon">🔒</span>
            <span>Zero raw file storage. Text is parsed in-memory on your machine.</span>
          </div>
        </main>
      )}

      {/* Compare 2 Versions Mode View */}
      {stage === 'idle' && appMode === 'compare' && (
        <main className="stage stage-idle">
          <div className="hero-container">
            <h1 className="hero-title">
              Spot <span className="highlight-text">redline changes</span> &amp; risk shifts.
            </h1>
            <p className="hero-sub">
              Upload two versions of a contract to see added clauses, deleted protections, and altered liabilities side-by-side.
            </p>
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

          <div className="compare-boxes-grid">
            <div
              className={`compare-box ${draftA.text ? 'has-file' : ''}`}
              onClick={() => fileInputARef.current?.click()}
            >
              <input
                ref={fileInputARef}
                type="file"
                accept=".pdf,.docx,.txt"
                hidden
                onChange={(e) => e.target.files?.[0] && handleDraftUpload(e.target.files[0], 'A')}
              />
              <div className="compare-box-label">VERSION A (ORIGINAL DRAFT)</div>
              <div className="compare-box-title">
                {draftA.name ? `📄 ${draftA.name}` : '+ Upload Original Agreement'}
              </div>
              <div className="compare-box-hint">The baseline version you started with</div>
            </div>

            <div
              className={`compare-box ${draftB.text ? 'has-file' : ''}`}
              onClick={() => fileInputBRef.current?.click()}
            >
              <input
                ref={fileInputBRef}
                type="file"
                accept=".pdf,.docx,.txt"
                hidden
                onChange={(e) => e.target.files?.[0] && handleDraftUpload(e.target.files[0], 'B')}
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
            onClick={runComparison}
            disabled={!draftA.text || !draftB.text}
          >
            ⚡ Compare Drafts &amp; Spot Redlines
          </button>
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
              {analysis.isTruncated && (
                <div className="truncation-alert" title="Long document analyzed up to 40,000 characters">
                  ⚡ First 40k chars analyzed
                </div>
              )}
            </div>
            <h2 className="doc-summary">{analysis.summary}</h2>

            {/* Grade & Safety Score Banner & Premium Triggers */}
            {(analysis.letterGrade || analysis.safetyScore !== undefined) && (
              <div className="grade-badge-container">
                {analysis.letterGrade && (
                  <div className={`grade-badge grade-${analysis.letterGrade.replace('+', 'plus')}`}>
                    {analysis.letterGrade}
                  </div>
                )}
                {analysis.safetyScore !== undefined && (
                  <div className="safety-score-pill">
                    <span className="score-num">{analysis.safetyScore}/100</span>
                    <span className="score-label">Contract Safety Score</span>
                  </div>
                )}

                <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {analysis.counterProposalEmail && (
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ padding: '6px 14px', fontSize: '12.5px', borderRadius: '8px', cursor: 'pointer' }}
                      onClick={() => setIsEmailOpen(true)}
                    >
                      ✉️ Counter-Proposal Email
                    </button>
                  )}
                  {analysis.renewalReminder && (
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '6px 14px', fontSize: '12.5px', borderRadius: '8px', cursor: 'pointer' }}
                      onClick={() => downloadCalendarReminder(analysis.renewalReminder)}
                    >
                      📅 Add Renewal (.ics)
                    </button>
                  )}
                </div>
              </div>
            )}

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
              {user && (
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ marginLeft: 'auto', padding: '5px 12px', fontSize: '12px', borderRadius: '6px' }}
                  onClick={() => saveReviewToVault(analysis, rawText, selectedRole, analysis.documentType || 'Contract Review')}
                >
                  {savedStatus === 'saved' ? '✓ Saved to Vault' : savedStatus === 'saving' ? 'Saving…' : '💾 Save to Vault'}
                </button>
              )}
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
      )}

      {/* Comparison Results View */}
      {stage === 'results' && comparison && (
        <main className="stage stage-results comparison-results">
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
                    <div key={i} className="deadline-item">
                      <div>
                        <strong>{d.title}</strong>
                        <p>{d.description}</p>
                      </div>
                      <button
                        type="button"
                        className="btn-calendar-add"
                        onClick={() => downloadCalendarReminder(d.title, d.description)}
                      >
                        🗓️ Export to Calendar (.ics)
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>
      )}

      {/* Supabase Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={(u) => setUser(u)}
      />

      {/* Supabase Contract Vault Slide-over Drawer */}
      <UserVaultDrawer
        isOpen={isVaultOpen}
        onClose={() => setIsVaultOpen(false)}
        user={user}
        onLoadReview={(rev) => {
          setAnalysis(rev.analysis)
          setRawText(rev.rawText)
          setSelectedRole(rev.role || 'neutral')
          setAppMode('single')
          setStage('results')
        }}
        onLoadComparison={(comp) => {
          setComparison(comp.comparison)
          setSelectedRole(comp.role || 'neutral')
          setAppMode('compare')
          setStage('results')
        }}
      />

      {/* 1-Click Bookmarklet Guide Modal */}
      <BookmarkletModal
        isOpen={isBookmarkletOpen}
        onClose={() => setIsBookmarkletOpen(false)}
      />

      {/* 1-Click Counter-Proposal Email Draft Modal */}
      <EmailModal
        isOpen={isEmailOpen}
        onClose={() => setIsEmailOpen(false)}
        emailDraft={analysis?.counterProposalEmail}
        docType={analysis?.documentType}
      />
    </div>
  )
}
