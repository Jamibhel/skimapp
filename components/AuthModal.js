'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [tab, setTab] = useState('signin') // 'signin' | 'signup' | 'magiclink' | 'forgotpassword'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  if (!isOpen) return null

  const supabase = createClient()

  const handleGoogleSignIn = async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const redirectTo = typeof window !== 'undefined'
        ? `${window.location.origin}/auth/callback`
        : undefined
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      })
      if (error) throw error
    } catch (err) {
      setErrorMsg(err.message || 'Failed to initiate Google Sign In.')
      setLoading(false)
    }
  }

  const handleSignIn = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      if (onAuthSuccess) onAuthSuccess(data.user)
      onClose()
    } catch (err) {
      setErrorMsg(err.message || 'Failed to sign in. Please check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  const handleSignUp = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined,
        },
      })
      if (error) throw error
      if (data.session) {
        if (onAuthSuccess) onAuthSuccess(data.user)
        onClose()
      } else {
        setSuccessMsg('Verification link sent! Check your inbox to confirm your account.')
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to sign up.')
    } finally {
      setLoading(false)
    }
  }

  const handleMagicLink = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined,
        },
      })
      if (error) throw error
      setSuccessMsg('Magic link sent! Check your email to sign in instantly.')
    } catch (err) {
      setErrorMsg(err.message || 'Failed to send magic link.')
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')
    setSuccessMsg('')
    try {
      const redirectTo = typeof window !== 'undefined'
        ? `${window.location.origin}/auth/update-password`
        : undefined
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo,
      })
      if (error) throw error
      setSuccessMsg('Password reset link sent! Check your email inbox to reset your password.')
    } catch (err) {
      setErrorMsg(err.message || 'Failed to send password reset email.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Close modal">
          ✕
        </button>

        <div className="modal-header">
          <div className="modal-logo">Skim<span className="logo-dot">.</span></div>
          <h2 className="modal-title">
            {tab === 'signin' && 'Sign in to your Vault'}
            {tab === 'signup' && 'Create your Skim account'}
            {tab === 'magiclink' && 'Sign in with Magic Link'}
            {tab === 'forgotpassword' && 'Reset your password'}
          </h2>
          <p className="modal-sub">
            Save contract reviews, track redline comparisons, and access your private encrypted vault.
          </p>
        </div>

        <button
          type="button"
          className="btn-google-auth"
          onClick={handleGoogleSignIn}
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
          <span>or continue with email</span>
        </div>

        <div className="modal-tabs">
          <button
            type="button"
            className={`modal-tab ${tab === 'signin' ? 'active' : ''}`}
            onClick={() => { setTab('signin'); setErrorMsg(''); setSuccessMsg(''); }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`modal-tab ${tab === 'signup' ? 'active' : ''}`}
            onClick={() => { setTab('signup'); setErrorMsg(''); setSuccessMsg(''); }}
          >
            Sign Up
          </button>
          <button
            type="button"
            className={`modal-tab ${tab === 'magiclink' ? 'active' : ''}`}
            onClick={() => { setTab('magiclink'); setErrorMsg(''); setSuccessMsg(''); }}
          >
            Magic Link
          </button>
        </div>

        {errorMsg && <div className="modal-alert alert-error">{errorMsg}</div>}
        {successMsg && <div className="modal-alert alert-success">{successMsg}</div>}

        {tab === 'signin' && (
          <form onSubmit={handleSignIn} className="modal-form">
            <div className="input-group">
              <label>Email address</label>
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="input-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label>Password</label>
                <button
                  type="button"
                  className="btn-text-link"
                  onClick={() => { setTab('forgotpassword'); setErrorMsg(''); setSuccessMsg(''); }}
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-primary btn-modal-submit" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        )}

        {tab === 'signup' && (
          <form onSubmit={handleSignUp} className="modal-form">
            <div className="input-group">
              <label>Your Name</label>
              <input
                type="text"
                placeholder="Alex Morgan"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="input-group">
              <label>Email address</label>
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="input-group">
              <label>Password (min 6 characters)</label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-primary btn-modal-submit" disabled={loading}>
              {loading ? 'Creating account…' : 'Create Free Account'}
            </button>
          </form>
        )}

        {tab === 'magiclink' && (
          <form onSubmit={handleMagicLink} className="modal-form">
            <div className="input-group">
              <label>Email address</label>
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-primary btn-modal-submit" disabled={loading}>
              {loading ? 'Sending link…' : 'Send Magic Link'}
            </button>
          </form>
        )}

        {tab === 'forgotpassword' && (
          <form onSubmit={handleResetPassword} className="modal-form">
            <div className="input-group">
              <label>Registered Email Address</label>
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-primary btn-modal-submit" disabled={loading}>
              {loading ? 'Sending reset link…' : 'Send Password Reset Email'}
            </button>
            <button
              type="button"
              className="btn-link-back"
              onClick={() => { setTab('signin'); setErrorMsg(''); setSuccessMsg(''); }}
            >
              ← Back to Sign In
            </button>
          </form>
        )}
      </div>
    </div>
  )
}