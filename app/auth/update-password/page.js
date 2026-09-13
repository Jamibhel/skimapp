'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function UpdatePasswordPage() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const router = useRouter()
  const supabase = createClient()

  const handleUpdatePassword = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')
    setSuccessMsg('')

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.')
      setLoading(false)
      return
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.')
      setLoading(false)
      return
    }

    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error

      setSuccessMsg('Your password has been successfully updated!')
      setTimeout(() => {
        router.push('/')
      }, 2500)
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update password. Link may have expired.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page-container">
      <div className="auth-card">
        <div className="modal-logo">Skim<span className="logo-dot">.</span></div>
        <h2 className="modal-title">Set New Password</h2>
        <p className="modal-sub">
          Enter a secure new password for your Skim account.
        </p>

        {errorMsg && <div className="modal-alert alert-error">{errorMsg}</div>}
        {successMsg && <div className="modal-alert alert-success">{successMsg}</div>}

        <form onSubmit={handleUpdatePassword} className="modal-form">
          <div className="input-group">
            <label>New Password</label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label>Confirm New Password</label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn-primary btn-modal-submit" disabled={loading}>
            {loading ? 'Updating password…' : 'Update Password & Sign In'}
          </button>
        </form>
      </div>
    </div>
  )
}
