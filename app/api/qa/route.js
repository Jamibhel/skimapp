import { NextResponse } from 'next/server'
import { answerContractQuestion } from '@/lib/ai'

export const runtime = 'nodejs'

export async function POST(req) {
  let body
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { text, question } = body || {}
  if (!text || !question) {
    return NextResponse.json({ error: 'Document text and question are required.' }, { status: 400 })
  }

  try {
    const answer = await answerContractQuestion({ text, question })
    return NextResponse.json({ answer })
  } catch (err) {
    console.error('QA error:', err)
    return NextResponse.json(
      { error: err.message || 'Failed to answer question.' },
      { status: 500 }
    )
  }
}