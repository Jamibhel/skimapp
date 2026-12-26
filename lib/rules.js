// Copied from skim-desktop/src/rules.js. Change both together.
// Local rules Skim can compare a contract with. The AI may only point to these by id, so every rule
// shown to a person has a source they can open. Summaries are ours: re-check them, and CHECKED, regularly.
const CHECKED = '2026-12-25'
const FCCPC = 'https://fccpc.gov.ng/consumers/consumer-rights-responsibilities/rights-responsibilities/'
const NO_REFUND = 'https://oal.law/no-refund-policy-nigeria-fccpa/'
const LABOUR = 'https://lawsofnigeria.placng.org/laws/L1.pdf'
const TENANCY = 'https://nnamdiebolegal.wordpress.com/wp-content/uploads/2017/10/tenancy-law-no-14-2011-laws-of-lagos-state.pdf'

const consumer = (section) => `Federal Competition and Consumer Protection Act 2018, section ${section}`
const labour = (section) => `Labour Act, section ${section}`
const tenancy = (section) => `Lagos State Tenancy Law 2011, section ${section}`

const NIGERIA = [
  { id: 'ng-consumer-void-terms', law: consumer('129'), url: FCCPC, text: 'A term is void if it frees a business from liability for its own negligence, fraud or poor performance.' },
  { id: 'ng-consumer-notice', law: consumer('128'), url: FCCPC, text: 'Terms that limit a business’s liability, or make the consumer cover its losses, must be pointed out before the deal is made.' },
  { id: 'ng-consumer-unfair', law: consumer('127'), url: NO_REFUND, text: 'A business can’t impose unfair, unreasonable or unjust terms, including making consumers give up rights on unfair terms.' },
  { id: 'ng-consumer-cancel', law: consumer('120'), url: FCCPC, text: 'A consumer can cancel an advance booking or order. The business may keep only a reasonable charge.' },
  { id: 'ng-consumer-return', law: consumer('122'), url: NO_REFUND, text: 'A consumer can return goods within a reasonable time for a full refund if they don’t match what was agreed or described.' },
  { id: 'ng-consumer-late', law: consumer('130'), url: FCCPC, text: 'Services must be delivered on time, and the consumer must be told promptly about a delay that can’t be avoided.' },
  { id: 'ng-work-written', law: labour('7'), url: LABOUR, text: 'The employer must give a covered worker written terms within three months of starting, including pay, hours, holidays and notice.' },
  { id: 'ng-work-notice', law: labour('11'), url: LABOUR, text: 'If the contract doesn’t set a longer notice period, it is one day up to three months of service, one week up to two years, two weeks up to five years, and one month from five years.' },
  { id: 'ng-work-deductions', law: labour('5'), url: LABOUR, text: 'An employer can’t take fines out of a covered worker’s wages. Allowed deductions can’t go over one third of a month’s pay.' },
  { id: 'ng-work-rest', law: labour('13'), url: LABOUR, text: 'A covered worker gets at least one hour of breaks in a day of six hours or more, and at least one full rest day in every seven.' },
  { id: 'ng-work-sick', law: labour('16'), url: LABOUR, text: 'A covered worker gets up to 12 paid working days a year for certified illness.' },
  { id: 'ng-work-holiday', law: labour('18'), url: LABOUR, text: 'A covered worker gets at least six paid working days of holiday after 12 months of continuous service.' },
  { id: 'ng-work-maternity', law: labour('54'), url: LABOUR, text: 'After six months of service, a covered worker on maternity leave gets at least half pay, and can’t be given notice during that leave.' },
]
const LAGOS = [
  { id: 'lagos-rent-advance', law: tenancy('4'), url: TENANCY, text: 'A landlord can’t ask a new tenant for more than one year’s rent in advance. For sitting tenants the limit is six months on a monthly tenancy and one year on a yearly one.' },
  { id: 'lagos-rent-notice', law: tenancy('13'), url: TENANCY, text: 'If the agreement doesn’t say otherwise, notice to leave is one month for a monthly tenancy, three months for a quarterly or half-yearly one, and six months for a yearly one.' },
  { id: 'lagos-rent-receipts', law: tenancy('10'), url: TENANCY, text: 'The landlord must give a separate receipt for a security deposit or service charge, and account in writing at least every six months for how it was spent.' },
  { id: 'lagos-rent-eviction', law: tenancy('44'), url: TENANCY, text: 'It’s an offence to throw a tenant out by force, or to threaten them to make them leave.' },
  { id: 'lagos-rent-increase', law: tenancy('37'), url: TENANCY, text: 'A sitting tenant can ask the court to decide that a rent increase is unreasonable.' },
  { id: 'lagos-rent-fees', law: tenancy('11'), url: TENANCY, text: 'Whoever hires a professional for the tenancy pays that professional’s fees.' },
]

const WORK_NOTE = 'The Labour Act mainly covers manual and clerical workers. It leaves out people in administrative, executive, technical or professional roles, so it may not apply to an office or management job.'
const LAGOS_NOTE = 'The 2011 tenancy law doesn’t cover Apapa, Ikeja GRA, Ikoyi or Victoria Island. Lagos passed a new tenancy bill on 4 December 2026. It was waiting for the governor’s signature when these rules were checked, so look for changes.'

const PLACES = {
  none: { name: 'Don’t check local rules', rules: [], notes: [] },
  nigeria: { name: 'Nigeria', rules: NIGERIA, notes: [WORK_NOTE] },
  lagos: { name: 'Nigeria (Lagos State)', rules: [...NIGERIA, ...LAGOS], notes: [WORK_NOTE, LAGOS_NOTE] },
}

const place = (id) => PLACES[Object.hasOwn(PLACES, id) ? id : 'none']

// What the AI is told about local rules.
function rulesPrompt(id) {
  const { rules, notes } = place(id)
  if (!rules.length) return ''
  return `Compare the contract with the local rules below, and only these. In localRules, list each rule that a specific term seems to conflict with or that clearly matters here, using its id. Skip rules for another kind of contract. Never mention any other law or section. If you can't tell whether a rule applies, say so in the finding. Return an empty list if none matter.
LOCAL RULES:
${rules.map((r) => `${r.id}: ${r.text}`).join('\n')}
LIMITS:
${notes.join('\n')}`
}

// Keeps only rules that exist for this place, and adds their fixed wording and source.
function checkedRules(id, found) {
  const { rules } = place(id)
  const seen = new Set()
  return (Array.isArray(found) ? found : []).flatMap((f) => {
    const rule = rules.find((r) => r.id === f?.ruleId)
    if (!rule || seen.has(rule.id)) return []
    seen.add(rule.id)
    return [{ id: rule.id, law: rule.law, url: rule.url, text: rule.text, finding: String(f.finding || ''), sourceSnippet: String(f.sourceSnippet || '') }]
  })
}

function notesFor(id, shown) {
  const has = (prefix) => shown.some((r) => r.id.startsWith(prefix))
  return [has('ng-work') && WORK_NOTE, has('lagos') && place(id) === PLACES.lagos && LAGOS_NOTE].filter(Boolean)
}


export { PLACES, CHECKED, rulesPrompt, checkedRules, notesFor }
