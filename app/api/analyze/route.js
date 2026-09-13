import { NextResponse } from 'next/server'
import { runContractAnalysis } from '@/lib/ai'

export const runtime = 'nodejs'

const RATE_LIMIT = 20
const RATE_WINDOW_MS = 60 * 1000
const requestLog = new Map()

function isRateLimited(key) {
  const now = Date.now()
  const timestamps = (requestLog.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS)
  timestamps.push(now)
  requestLog.set(key, timestamps)
  return timestamps.length > RATE_LIMIT
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-requested-with',
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders })
}

export async function POST(req) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (isRateLimited(ip)) {
    return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429, headers: corsHeaders })
  }

  let body
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400, headers: corsHeaders })
  }

  const { text, role = 'neutral' } = body || {}
  if (!text || typeof text !== 'string' || text.trim().length < 25) {
    return NextResponse.json({ error: 'No usable document text was provided.' }, { status: 400, headers: corsHeaders })
  }

  if (text.length > 250000) {
    return NextResponse.json(
      { error: 'Document text is too large (maximum 250,000 characters supported).' },
      { status: 413, headers: corsHeaders }
    )
  }

  try {
    const analysis = await runContractAnalysis({ text, role })
    return NextResponse.json(analysis, { headers: corsHeaders })
  } catch (err) {
    console.error('Analysis error:', err)
    return NextResponse.json(
      { error: err.message || 'Failed to analyze document. Please check your AI API key in .env.local.' },
      { status: 500, headers: corsHeaders }
    )
  }
}