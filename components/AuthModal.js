'use client'

import { useState } from 'react'
import { resetPassword, signIn, signInWithGoogle, signUp } from '@/lib/firebase'

const TITLES = { signin: 'Sign in to your vault', signup: 'Create your Skim account', forgot: 'Reset your password' }

export default function AuthModal({ isOpen, onClose }) {
  const [tab, setTab] = useState('signin') // signin | signup | forgot
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  if (!isOpen) return null

  // Google's window can't report back to an app opened from the iPhone Home Screen.
  const googleWorks = !navigator.standalone

  const show = (next) => {
    setTab(next)
    setErrorMsg('')
    setSuccessMsg('')
  }

  const run = async (action) => {
    setLoading(true)
    setErrorMsg('')
    try {
      if (await action()) {
        setPassword('')
        show('signin') // for next time
        onClose()
      }
    } catch (err) {
      setErrorMsg(err.message)
    }
    setLoading(false)
  }

  const submit = (e) => {
    e.preventDefault()
    run(async () => {
      if (tab !== 'forgot') return (tab === 'signin' ? signIn : signUp)(email, password)
      await resetPassword(email)
      setSuccessMsg('If there’s an account with that email, a reset link is on its way. Check your spam folder too.')
    })
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Close">
          ✕
        </button>

        <div className="modal-header">
          <div className="modal-logo">Skim<span className="logo-dot">.</span></div>
          <h2 className="modal-title">{TITLES[tab]}</h2>
          <p className="modal-sub">Save your reviews and comparisons, and open them on any device.</p>
        </div>

        {googleWorks && (
          <>
            <button
              type="button"
              className="btn-google-auth"
              onClick={() => run(signInWithGoogle)}
              disabled={loading}
            >
              <svg className="google-icon" viewBox="0 0 24 24" width="18" height="18">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>
            <div className="auth-divider">
              <span>or use your email</span>
            </div>
          </>
        )}

        <div className="modal-tabs">
          <button type="button" className={`modal-tab ${tab === 'signin' ? 'active' : ''}`} onClick={() => show('signin')}>Sign in</button>
          <button type="button" className={`modal-tab ${tab === 'signup' ? 'active' : ''}`} onClick={() => show('signup')}>Create account</button>
        </div>

        {errorMsg && <div className="modal-alert alert-error" role="alert">{errorMsg}</div>}
        {successMsg && <div className="modal-alert alert-success" role="status">{successMsg}</div>}

        <form onSubmit={submit} className="modal-form">
          <div className="input-group">
            <label htmlFor="auth-email">Email address</label>
            <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {tab !== 'forgot' && (
            <div className="input-group">
              <label htmlFor="auth-password">{tab === 'signup' ? 'Password (at least 8 characters)' : 'Password'}</label>
              <input
                id="auth-password"
                type="password"
                autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
                required
                minLength={tab === 'signup' ? 8 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}
          <button type="submit" className="btn-primary btn-modal-submit" disabled={loading}>
            {loading ? 'One moment…' : { signin: 'Sign in', signup: 'Create account', forgot: 'Send reset link' }[tab]}
          </button>
          {tab === 'signin' && <button type="button" className="btn-link-back" onClick={() => show('forgot')}>Forgot password?</button>}
        </form>
      </div>
    </div>
  )
}
