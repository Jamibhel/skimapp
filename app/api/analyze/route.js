import { runContractAnalysis } from '@/lib/ai'
import { guarded } from '@/lib/guard'
import { MAX_CHARS, pickLanguage, pickPlace, pickRole } from '@/lib/options'

export const maxDuration = 180

export const POST = guarded('analyze', 20, async ({ text, role, language, place }) => {
  if (typeof text !== 'string' || text.trim().length < 25) return { error: 'No readable text was found in that document.' }
  if (text.length > MAX_CHARS) return { error: 'That document is too long for Skim to review.', status: 413 }
  return { data: await runContractAnalysis({ text, role: pickRole(role), language: pickLanguage(language), place: pickPlace(place) }) }
})
