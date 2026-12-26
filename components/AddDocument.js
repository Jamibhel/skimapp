'use client'

import { useEffect, useRef, useState } from 'react'
import { ACCEPT, isPhoto, readDocument, readPhoto } from '@/lib/read-document'

// Takes one file, or photos of each page of a paper contract, and hands back the text.
export default function AddDocument({ onText }) {
  const [pages, setPages] = useState([])
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const camera = useRef(null)
  const picker = useRef(null)
  const urls = useRef(new Set())

  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), [])

  const add = async (list) => {
    const files = [...list]
    if (!files.length || status) return
    setError('')
    const photos = files.filter(isPhoto)
    if (photos.length === files.length) {
      setPages((old) => [...old, ...photos.map((file) => {
        const url = URL.createObjectURL(file)
        urls.current.add(url)
        return { id: crypto.randomUUID(), file, url }
      })])
      return
    }
    if (files.length > 1) return setError('Add one file at a time, or several photos together.')
    setStatus('Opening your file…')
    try {
      onText(await readDocument(files[0], setStatus), files[0].name)
    } catch (err) {
      setError(err.message)
      setStatus('')
    }
  }

  // Contracts sent here from another app's share menu (Android). See public/sw.js.
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('shared')) return
    history.replaceState(null, '', location.pathname)
    ;(async () => {
      const cache = await caches.open('skim-shared')
      const files = await Promise.all((await cache.keys()).map(async (key) => {
        const res = await cache.match(key)
        return new File([await res.blob()], decodeURIComponent(res.headers.get('x-name')), { type: res.headers.get('content-type') })
      }))
      await caches.delete('skim-shared')
      if (files.length) add(files)
      else setError('Skim didn’t receive that file. Try choosing it here instead.')
    })().catch(() => setError('Skim couldn’t open that file. Try choosing it here instead.'))
  }, [])

  const readPages = async () => {
    setError('')
    const texts = []
    try {
      for (const [i, page] of pages.entries()) {
        setStatus(`Reading page ${i + 1} of ${pages.length}…`)
        const text = await readPhoto(page.file)
        if (text.length < 25) throw new Error(`Skim couldn’t read page ${i + 1}. Remove it, then retake it flat, in good light, with the page filling the frame.`)
        texts.push(text)
      }
      onText(texts.join('\n\n'), pages.length > 1 ? `Photos (${pages.length} pages)` : 'Photo')
    } catch (err) {
      setError(err.message)
      setStatus('')
    }
  }

  const input = (ref, props) => (
    <input ref={ref} type="file" hidden {...props} onChange={(e) => { add(e.target.files); e.target.value = '' }} />
  )

  return (
    <div
      className={`dropzone add-doc ${dragOver ? 'drag-over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => { e.preventDefault(); setDragOver(false); add(e.dataTransfer.files) }}
    >
      {input(camera, { accept: 'image/*', capture: 'environment' })}
      {input(picker, { accept: ACCEPT, multiple: true })}

      {pages.length > 0 && (
        <ol className="page-tray">
          {pages.map((page, i) => (
            <li key={page.id}>
              <img src={page.url} alt={`Page ${i + 1}`} />
              <span>Page {i + 1}</span>
              {!status && <button type="button" aria-label={`Remove page ${i + 1}`} onClick={() => setPages((old) => old.filter((p) => p !== page))}>✕</button>}
            </li>
          ))}
        </ol>
      )}

      {status ? <p className="add-status" role="status"><span className="spinner" />{status}</p> : (
        <div className="add-buttons">
          {pages.length > 0 && (
            <button type="button" className="btn-primary" onClick={readPages}>Review {pages.length === 1 ? 'this page' : `these ${pages.length} pages`}</button>
          )}
          <button type="button" className={pages.length ? 'btn-secondary' : 'btn-primary'} onClick={() => camera.current.click()}>
            {pages.length ? 'Photograph the next page' : 'Photograph a contract'}
          </button>
          <button type="button" className="btn-secondary" onClick={() => picker.current.click()}>{pages.length ? 'Add from my photos' : 'Choose a file or photos'}</button>
        </div>
      )}
      {error && <p className="add-error" role="alert">{error}</p>}
      <div className="dropzone-hint">{pages.length ? 'Photograph every page, in order.' : 'PDF, Word, TXT or photos in English'}</div>
    </div>
  )
}

