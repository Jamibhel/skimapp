'use client'

import { useEffect, useRef, useState } from 'react'
import AuthModal from './AuthModal'
import BookmarkletModal from './BookmarkletModal'
import Comparer from './Comparer'
import InstallPrompt from './InstallPrompt'
import Reviewer from './Reviewer'
import UserVaultDrawer from './UserVaultDrawer'
import { accountsOn, signOut, watchUser } from '@/lib/firebase'

export default function HomeApp({ privacy }) {
  const [mode, setMode] = useState('single') // single | compare
  const [stage, setStage] = useState('idle')
  const [round, setRound] = useState(0) // changing this starts afresh
  const [opened, setOpened] = useState(null)
  const [user, setUser] = useState(null)
  const [modal, setModal] = useState('') // auth | vault | scanner
  const [accountError, setAccountError] = useState('')

  const start = (next) => {
    setMode(next)
    setOpened(null)
    setRound((n) => n + 1)
  }

  // Signing out clears the screen, so the next person on a shared phone can't read what was open.
  const signedIn = useRef(false)
  useEffect(() => watchUser((next) => {
    if (signedIn.current && !next) {
      start('single')
      setModal('')
    }
    signedIn.current = Boolean(next)
    setUser(next)
  }), [])
  const leave = async () => {
    setAccountError('')
    try {
      await signOut()
    } catch (err) {
      setAccountError(`You’re still signed in. ${err.message}`)
    }
  }
  const Current = mode === 'single' ? Reviewer : Comparer

  return (
    <div className="app">
      <header className="topbar">
        <button type="button" className="logo-group logo-button" onClick={() => start('single')}>
          <span className="logo">Skim<span className="logo-dot">.</span></span>
          <span className="tagline">reads the fine print</span>
        </button>

        <div className="topbar-right-group">
          <button type="button" className="btn-web-scanner" onClick={() => setModal('scanner')}>⚡ 1-Click Web Scanner</button>
          {user ? (
            <div className="user-profile-capsule">
              <button type="button" className="btn-vault" onClick={() => setModal('vault')}>📁 My Vault</button>
              <div className="user-info-pill" title={user.email}>
                <span className="user-avatar-badge">👤</span>
                <span className="user-email-text">{user.email?.split('@')[0]}</span>
              </div>
              <button type="button" className="btn-signout" onClick={leave}>Sign out</button>
            </div>
          ) : accountsOn && (
            <button type="button" className="btn-signin" onClick={() => setModal('auth')}>Sign in</button>
          )}
        </div>

        {stage === 'idle' && (
          <div className="mode-toggle-pill">
            <button type="button" className={`mode-btn ${mode === 'single' ? 'active' : ''}`} onClick={() => start('single')}>📄 Review a contract</button>
            <button type="button" className={`mode-btn ${mode === 'compare' ? 'active' : ''}`} onClick={() => start('compare')}>⚖️ Compare versions</button>
          </div>
        )}
      </header>

      {accountError && <p className="add-error" role="alert">{accountError}</p>}

      <Current key={`${mode}-${round}`} privacy={privacy} user={user} opened={opened} onStage={setStage}>
        <div className="hero-container">
          <h1 className="hero-title">Know what you’re <br /><span className="highlight-text">agreeing to</span>.</h1>
          <p className="hero-sub">Photograph or upload a contract. Skim explains it in plain words and points out what to watch for.</p>
        </div>
      </Current>
      <InstallPrompt show={stage === 'idle'} />

      <AuthModal isOpen={modal === 'auth'} onClose={() => setModal('')} />
      <UserVaultDrawer
        isOpen={modal === 'vault'}
        onClose={() => setModal('')}
        user={user}
        onLoadReview={(item) => { start('single'); setOpened(item) }}
        onLoadComparison={(item) => { start('compare'); setOpened(item) }}
      />
      <BookmarkletModal isOpen={modal === 'scanner'} onClose={() => setModal('')} />
    </div>
  )
}
