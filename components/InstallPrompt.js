'use client'

import { useEffect, useState } from 'react'

// Android can ask to install. iPhones can't, so people are shown the steps.
// It stays mounted and only hides, because the browser makes its offer once per page load.
export default function InstallPrompt({ show }) {
  const [offer, setOffer] = useState(null) // 'iphone', or the browser's own install request

  useEffect(() => {
    if (matchMedia('(display-mode: standalone)').matches || navigator.standalone || localStorage.getItem('skim-install-hidden')) return
    const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    if (iphone) return setOffer('iphone')
    const ready = (e) => { e.preventDefault(); setOffer(e) }
    const done = () => setOffer(null)
    addEventListener('beforeinstallprompt', ready)
    addEventListener('appinstalled', done)
    return () => { removeEventListener('beforeinstallprompt', ready); removeEventListener('appinstalled', done) }
  }, [])

  if (!offer || !show) return null
  const hide = () => { localStorage.setItem('skim-install-hidden', '1'); setOffer(null) }
  return (
    <aside className="install-card">
      <img src="/icons/icon-192.png" alt="" width="44" height="44" />
      <div>
        <strong>Put Skim on your Home Screen</strong>
        {offer === 'iphone' && <p>In Safari, tap Share (it may be under the three dots), then Add to Home Screen.</p>}
      </div>
      {offer !== 'iphone' && <button type="button" className="btn-primary" onClick={() => { offer.prompt(); setOffer(null) }}>Install</button>}
      <button type="button" className="install-close" aria-label="Hide this" onClick={hide}>✕</button>
    </aside>
  )
}
