'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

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

  const supabase = createClient()

  const fetchVaultData = async () => {
    if (!user) return
    setLoading(true)
    try {
      const [revRes, compRes] = await Promise.all([
        supabase
          .from('contract_reviews')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('contract_comparisons')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ])

      if (revRes.data) setReviews(revRes.data)
      if (compRes.data) setComparisons(compRes.data)
    } catch (err) {
      console.error('Error loading vault:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen && user) {
      fetchVaultData()
    }
  }, [isOpen, user])

  const deleteReview = async (id, e) => {
    e.stopPropagation()
    if (!confirm('Are you sure you want to remove this saved review?')) return
    await supabase.from('contract_reviews').delete().eq('id', id)
    setReviews((prev) => prev.filter((r) => r.id !== id))
  }

  const deleteComparison = async (id, e) => {
    e.stopPropagation()
    if (!confirm('Are you sure you want to remove this saved comparison?')) return
    await supabase.from('contract_comparisons').delete().eq('id', id)
    setComparisons((prev) => prev.filter((c) => c.id !== id))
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
          {loading && <div className="vault-loading">Loading saved vault files…</div>}

          {!loading && tab === 'reviews' && (
            <div className="vault-list">
              {reviews.length === 0 ? (
                <div className="vault-empty">
                  <span className="empty-icon">📁</span>
                  <p>No saved reviews yet.</p>
                  <span>Upload any contract while signed in to automatically save it to your vault.</span>
                </div>
              ) : (
                reviews.map((r) => (
                  <div
                    key={r.id}
                    className="vault-item"
                    onClick={() => {
                      onLoadReview({
                        analysis: {
                          documentType: r.document_type,
                          parties: r.parties,
                          summary: r.summary,
                          flags: r.flags,
                          keyPoints: r.key_points,
                          actionableChecklist: r.actionable_checklist,
                        },
                        rawText: r.raw_text,
                        role: r.role_lens,
                      })
                      onClose()
                    }}
                  >
                    <div className="vault-item-header">
                      <span className="vault-item-badge">{r.document_type || 'Contract'}</span>
                      <span className="vault-item-date">
                        {new Date(r.created_at).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="vault-item-title">{r.summary?.slice(0, 100)}…</div>
                    <div className="vault-item-footer">
                      <span className="vault-item-flags">
                        ⚠️ {r.flags?.length || 0} risk flags
                      </span>
                      <button
                        className="vault-btn-delete"
                        onClick={(e) => deleteReview(r.id, e)}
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

          {!loading && tab === 'comparisons' && (
            <div className="vault-list">
              {comparisons.length === 0 ? (
                <div className="vault-empty">
                  <span className="empty-icon">⚖️</span>
                  <p>No saved comparisons yet.</p>
                  <span>Compare two contract versions while signed in to save the redline diff.</span>
                </div>
              ) : (
                comparisons.map((c) => (
                  <div
                    key={c.id}
                    className="vault-item"
                    onClick={() => {
                      onLoadComparison({
                        comparison: c.comparison_data,
                        role: c.role_lens,
                      })
                      onClose()
                    }}
                  >
                    <div className="vault-item-header">
                      <span className={`risk-shift-badge ${
                        c.risk_shift === 'improved'
                          ? 'badge-improved'
                          : c.risk_shift === 'worsened'
                          ? 'badge-worsened'
                          : 'badge-neutral'
                      }`}>
                        {c.risk_shift === 'improved' ? '🟢 Improved' : c.risk_shift === 'worsened' ? '🔴 Worsened' : '⚖️ Neutral'}
                      </span>
                      <span className="vault-item-date">
                        {new Date(c.created_at).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="vault-item-title">{c.change_summary?.slice(0, 110)}…</div>
                    <div className="vault-item-footer">
                      <span className="vault-item-sub">
                        {c.draft_a_name || 'Draft A'} vs {c.draft_b_name || 'Draft B'}
                      </span>
                      <button
                        className="vault-btn-delete"
                        onClick={(e) => deleteComparison(c.id, e)}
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