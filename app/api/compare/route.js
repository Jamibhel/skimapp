import { NextResponse } from 'next/server'
import { runContractComparison } from '@/lib/ai'

export const runtime = 'nodejs'

export async function POST(req) {
  let body
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request payload.' }, { status: 400 })
  }

  const { textA, textB, role = 'neutral' } = body || {}
  if (!textA || !textB || typeof textA !== 'string' || typeof textB !== 'string') {
    return NextResponse.json(
      { error: 'Both original (Version A) and revised (Version B) document texts are required.' },
      { status: 400 }
    )
  }

  try {
    const comparison = await runContractComparison({ textA, textB, role })
    return NextResponse.json(comparison)
  } catch (err) {
    console.error('Comparison error:', err)
    return NextResponse.json(
      { error: err.message || 'Failed to compare contract drafts.' },
      { status: 500 }
    )
  }
}