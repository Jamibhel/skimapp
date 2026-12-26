import { getProvider } from './ai'

const NAMES = { cloudflare: 'Cloudflare', gemini: 'Google' }

// What people are told before they add a contract. Runs on the server, because it depends on the AI key in use.
export function privacyNote() {
  const provider = getProvider()
  const service = provider ? `${NAMES[provider]}’s AI` : 'an AI service'
  return `Your file or photo stays on your device. Its words are sent to ${service} for the review. Skim stores them only if you save the review.${
    provider === 'gemini' ? ' On its free plan, Google may read them and use them to improve its products, so don’t add anything confidential.' : ''}`
}
