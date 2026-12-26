import { runContractComparison } from '@/lib/ai'
import { guarded } from '@/lib/guard'
import { MAX_CHARS, pickRole } from '@/lib/options'

export const maxDuration = 180

export const POST = guarded('compare', 20, async ({ textA, textB, role }) => {
  if (![textA, textB].every((t) => typeof t === 'string' && t.trim().length >= 25)) return { error: 'Add both versions of the contract first.' }
  if (textA.length + textB.length > MAX_CHARS) return { error: 'Those documents are too long for Skim to compare.', status: 413 }
  return { data: await runContractComparison({ textA, textB, role: pickRole(role) }) }
})
