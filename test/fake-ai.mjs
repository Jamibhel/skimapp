// Loaded into the server by e2e.mjs: answers in place of the AI service, so tests cost nothing.
import { appendFileSync } from 'node:fs'

const real = globalThis.fetch
const review = {
  documentType: 'Freelance Agreement', parties: 'A designer and a studio.', summary: 'A design contract.', letterGrade: 'C', safetyScore: 62,
  keyPoints: [{ label: 'Payment', detail: 'Paid after 60 days.', sourceSnippet: 'payment' }],
  flags: [
    { severity: 'low', title: 'Small print', explanation: 'Minor.' },
    { severity: 'high', title: 'Renews by itself', explanation: '<img src=x onerror=alert(1)> It renews for *all* tenants.', recommendation: 'Can this be monthly?', suggestedWording: 'Either side may cancel with 30 days’ notice.', sourceSnippet: 'agreement' },
  ],
  actionableChecklist: ['Ask for the deposit rules.'],
  deadlines: [{ title: 'Last day to cancel', date: '2027-03-01', timing: '30 days before it ends' }, { title: 'Notice', date: 'soon', timing: 'Unclear' }],
  localRules: [{ ruleId: 'ng-consumer-unfair', finding: 'This may be unfair.' }, { ruleId: 'made-up', finding: 'Invented law.' }],
  counterProposalEmail: 'Hello, could we change the renewal?',
}
const comparison = { changeSummary: 'The fee went up.', riskShift: 'worsened', riskShiftExplanation: 'You pay more.', addedClauses: [{ title: 'Late fee', explanation: 'New fee', severity: 'high' }] }

globalThis.fetch = async (url, init) => {
  if (!String(url).startsWith('https://api.cloudflare.com/')) return real(url, init)
  appendFileSync(process.env.FAKE_AI_LOG, `${init.body}\n`)
  const [system, user] = JSON.parse(init.body).messages.map((m) => m.content)
  if (user.includes('USE UP THE LIMIT')) return new Response('secret detail', { status: 429 })
  const answer = system.includes('Compare Version A') ? JSON.stringify(comparison) : system.includes('Answer questions') ? 'Yes, with 30 days’ notice.' : `\`\`\`json\n${JSON.stringify(review)}\n\`\`\``
  return Response.json({ choices: [{ message: { content: answer } }] })
}
