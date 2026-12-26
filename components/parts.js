'use client'

import { useEffect, useState } from 'react'
import { addToCalendar } from '@/lib/client'
import { ROLES } from '@/lib/options'

export function Loading({ messages }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setI((n) => (n + 1) % messages.length), 2500)
    return () => clearInterval(timer)
  }, [])
  return (
    <main className="stage stage-loading">
      <div className="scan-doc">
        <div className="scan-lines">{Array.from({ length: 8 }, (_, n) => <div key={n} className="line" />)}</div>
        <div className="scan-bar" />
      </div>
      <div className="loading-status" role="status">{messages[i]}</div>
      <p className="panel-note">This can take a minute. Keep Skim open.</p>
    </main>
  )
}

export function ErrorCard({ message, onRetry, onReset }) {
  return (
    <main className="stage stage-error">
      <div className="error-card" role="alert">
        <div className="error-title">Skim couldn’t finish the review</div>
        <div className="error-message">{message}</div>
        <button type="button" className="btn-primary" onClick={onRetry}>Try again</button>
        <button type="button" className="btn-secondary" onClick={onReset}>Use another file</button>
      </div>
    </main>
  )
}

export function RolePicker({ role, onChange }) {
  return (
    <div className="role-selector-card">
      <div className="role-label">Reviewing as:</div>
      <div className="role-pills">
        {ROLES.map((r) => (
          <button key={r.id} type="button" aria-pressed={role === r.id} className={`role-pill ${role === r.id ? 'active' : ''}`} onClick={() => onChange(r.id)}>
            <span className="role-icon">{r.icon}</span>
            <span>{r.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function CopyButton({ label, text }) {
  const [note, setNote] = useState('')
  const copy = async (e) => {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(typeof text === 'function' ? text() : text)
      setNote('Copied')
    } catch {
      setNote('Couldn’t copy')
    }
    setTimeout(() => setNote(''), 2000)
  }
  return <button type="button" className="btn-secondary" onClick={copy}>{note || label}</button>
}

export function Deadline({ title, note, date }) {
  const [day, setDay] = useState(date || '')
  const [error, setError] = useState('')
  const add = async () => {
    if (!day) return setError('Pick a date first.')
    setError('')
    await addToCalendar(title, note, day).catch(() => setError('Skim couldn’t open your calendar.'))
  }
  return (
    <div className="info-card">
      <strong>{title}</strong>
      <p>{note}</p>
      <div className="deadline-row">
        <input type="date" aria-label={`Date for ${title}`} value={day} onChange={(e) => setDay(e.target.value)} />
        <button type="button" className="btn-secondary" onClick={add}>Add to calendar</button>
      </div>
      {error && <p className="add-error" role="alert">{error}</p>}
    </div>
  )
}
