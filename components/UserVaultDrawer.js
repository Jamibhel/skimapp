'use client'

import { useEffect, useState } from 'react'
import { deleteItem, listItems } from '@/lib/firebase'

export default function UserVaultDrawer({
  isOpen,
  onClose,
  user,
  onLoadReview,
  onLoadComparison,
}) {
  const [tab, setTab] = useState('reviews') // 'reviews' | 'comparisons'
  const [reviews, setReviews] = useState([])
  const [comparisons, setComparisons] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen || !user) return
    let current = true
    setReviews([])
    setComparisons([])
    setError('')
    setLoading(true)
    Promise.all([listItems('reviews'), listItems('comparisons')])
      .then(([r, c]) => { if (current) { setReviews(r); setComparisons(c) } })
      .catch((err) => { if (current) setError(err.message) })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [isOpen, user])

  const remove = async (kind, id, setList, e) => {
    e.stopPropagation()
    if (!confirm('Delete this from your vault?')) return
    try {
      await deleteItem(kind, id)
      setList((old) => old.filter((item) => item.id !== id))
    } catch (err) {
      setError(err.message)
    }
  }

  if (!isOpen) return null

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div className="drawer-header-left">
            <span className="drawer-icon">🔒</span>
            <div>
              <h2 className="drawer-title">My Contract Vault</h2>
              <div className="drawer-subtitle">{user?.email}</div>
            </div>
          </div>
          <button className="drawer-close-btn" onClick={onClose} aria-label="Close vault">
            ✕
          </button>
        </div>

        <div className="drawer-tabs">
          <button
            type="button"
            className={`drawer-tab ${tab === 'reviews' ? 'active' : ''}`}
            onClick={() => setTab('reviews')}
          >
            📄 Single Reviews ({reviews.length})
          </button>
          <button
            type="button"
            className={`drawer-tab ${tab === 'comparisons' ? 'active' : ''}`}
            onClick={() => setTab('comparisons')}
          >
            ⚖️ Redline Diffs ({comparisons.length})
          </button>
        </div>

        <div className="drawer-content">
          {error && <p className="add-error" role="alert">{error}</p>}
          {loading && <div className="vault-loading">Loading saved vault files…</div>}

          {!loading && !error && tab === 'reviews' && (
            <div className="vault-list">
              {reviews.length === 0 ? (
                <div className="vault-empty">
                  <span className="empty-icon">📁</span>
                  <p>No saved reviews yet.</p>
                  <span>After a review, tap “Save to my vault” to keep it here.</span>
                </div>
              ) : (
                reviews.map((r) => (
                  <div
                    key={r.id}
                    className="vault-item"
                    onClick={() => {
                      onLoadReview(r)
                      onClose()
                    }}
                  >
                    <div className="vault-item-header">
                      <span className="vault-item-badge">{r.data.analysis.documentType || 'Contract'}</span>
                      <span className="vault-item-date">
                        {r.createdAt.toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="vault-item-title">{r.data.analysis.summary?.slice(0, 100)}…</div>
                    <div className="vault-item-footer">
                      <span className="vault-item-flags">
                        ⚠️ {r.data.analysis.flags?.length || 0} risk flags
                      </span>
                      <button
                        className="vault-btn-delete"
                        onClick={(e) => remove('reviews', r.id, setReviews, e)}
                        title="Delete from vault"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {!loading && !error && tab === 'comparisons' && (
            <div className="vault-list">
              {comparisons.length === 0 ? (
                <div className="vault-empty">
                  <span className="empty-icon">⚖️</span>
                  <p>No saved comparisons yet.</p>
                  <span>After a comparison, tap “Save to my vault” to keep it here.</span>
                </div>
              ) : (
                comparisons.map((c) => (
                  <div
                    key={c.id}
                    className="vault-item"
                    onClick={() => {
                      onLoadComparison(c)
                      onClose()
                    }}
                  >
                    <div className="vault-item-header">
                      <span className={`risk-shift-badge ${
                        c.data.comparison.riskShift === 'improved'
                          ? 'badge-improved'
                          : c.data.comparison.riskShift === 'worsened'
                          ? 'badge-worsened'
                          : 'badge-neutral'
                      }`}>
                        {c.data.comparison.riskShift === 'improved' ? '🟢 Improved' : c.data.comparison.riskShift === 'worsened' ? '🔴 Worsened' : '⚖️ Neutral'}
                      </span>
                      <span className="vault-item-date">
                        {c.createdAt.toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="vault-item-title">{c.data.comparison.changeSummary?.slice(0, 110)}…</div>
                    <div className="vault-item-footer">
                      <span className="vault-item-sub">
                        {c.name}
                      </span>
                      <button
                        className="vault-btn-delete"
                        onClick={(e) => remove('comparisons', c.id, setComparisons, e)}
                        title="Delete from vault"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}