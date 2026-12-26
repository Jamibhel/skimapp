import { answerContractQuestion } from '@/lib/ai'
import { guarded } from '@/lib/guard'
import { MAX_CHARS } from '@/lib/options'

export const maxDuration = 180

export const POST = guarded('qa', 40, async ({ text, question }) => {
  if (typeof text !== 'string' || !text.trim() || typeof question !== 'string' || !question.trim()) return { error: 'Type a question first.' }
  if (text.length > MAX_CHARS) return { error: 'That document is too long for Skim to read.', status: 413 }
  if (question.length > 1000) return { error: 'That question is too long.' }
  return { data: { answer: await answerContractQuestion({ text, question }) } }
})
