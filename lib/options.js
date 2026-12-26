export const ROLES = [
  { id: 'neutral', label: 'Neutral / General', icon: '⚖️' },
  { id: 'tenant', label: 'Tenant / Renter', icon: '🏠' },
  { id: 'employee', label: 'Employee / Worker', icon: '💼' },
  { id: 'freelancer', label: 'Freelancer / Contractor', icon: '💻' },
  { id: 'buyer', label: 'Buyer / Consumer', icon: '🛒' },
]
export const LANGUAGES = ['English', 'Nigerian Pidgin', 'Yoruba', 'Hausa', 'Igbo', 'French', 'Portuguese', 'Spanish', 'Arabic', 'Swahili', 'Hindi']
export const PLACES = [
  { id: 'none', label: 'Don’t check' },
  { id: 'nigeria', label: 'Nigeria' },
  { id: 'lagos', label: 'Nigeria (Lagos State)' },
]
export const MAX_CHARS = 250000

const ROLE_IDS = [...ROLES.map((r) => r.id), 'vendor'] // 'vendor' is offered by the web scanner page
export const pickRole = (v) => (ROLE_IDS.includes(v) ? v : 'neutral')
export const pickLanguage = (v) => (LANGUAGES.includes(v) ? v : 'English')
export const pickPlace = (v) => (PLACES.some((p) => p.id === v) ? v : 'none')
