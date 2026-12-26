export const TOOLS = [
  {
    slug: 'lease-agreement-analyzer',
    name: 'Lease Agreement Risk Analyzer',
    meta_title: 'Lease Agreement Analyzer | Check Rent Traps Free — Skim',
    meta_description: 'Scan residential leases for hidden fees, entry notice violations, and early termination traps. Clear answers in plain words.',
    h1: 'Lease Agreement Analyzer | Catch Hidden Landlord Traps Free',
    tagline: 'Spot auto-renewals, deposit retention clauses, and unfair tenant liabilities in seconds.',
    defaultRole: 'tenant',
    documentTypeName: 'Residential Lease Agreement',
    introduction: 'The Lease Agreement Analyzer helps renters and tenants review residential apartment and home leases before signing. It flags illegal or one-sided terms such as unfair security deposit deductions, insufficient entry notice periods, automatic renewal clauses, and unreasonable maintenance fee shifts.',
    best_practices: [
      'Look for exact statutory notice requirements for landlord entry (usually 24–48 hours).',
      'Check whether late fee amounts exceed state-mandated caps or legal limits.',
      'Verify specific conditions required for the full return of your security deposit.',
      'Identify whether joint-and-several liability binds you to roommates\' unpaid rent.',
    ],
    how_to_steps: [
      {
        name: 'Upload your lease',
        text: 'Drag and drop your PDF, DOCX, or TXT lease file into Skim, or photograph each page.',
      },
      {
        name: 'Review highlighted risk flags',
        text: 'Skim categorizes terms into High, Medium, and Low risk with direct citations to original clauses.',
      },
      {
        name: 'Ask follow-up questions',
        text: 'Use the interactive Q&A assistant to clarify pet policies, subletting rules, or guest limits.',
      },
    ],
    faqs: [
      {
        q: 'Is my lease document uploaded to your servers or stored in a database?',
        a: 'Your file stays on your device. Its words are sent to an AI service to write the review. Skim stores them only if you sign in and save the review, and you can delete saved reviews at any time.',
      },
      {
        q: 'Can Skim catch automatic lease renewal clauses?',
        a: 'Yes. Skim specifically scans for 30-, 60-, or 90-day written notice requirements and rollover clauses that lock you into another full term.',
      },
    ],
    related_tools: ['terms-of-service-summarizer', 'nda-risk-scanner'],
  },
  {
    slug: 'freelance-contract-checker',
    name: 'Freelance Contract & Scope Checker',
    meta_title: 'Freelance Contract Checker | Protect Your IP & Fees — Skim',
    meta_description: 'Audit freelance client agreements for scope creep, delayed payments, unlimited revisions, and unfair IP transfers. 100% free.',
    h1: 'Freelance Contract Checker | Protect Your Rates & Copyright',
    tagline: 'Ensure you get paid on time and retain your work rights until full payment.',
    defaultRole: 'freelancer',
    documentTypeName: 'Freelance Services Agreement',
    introduction: 'The Freelance Contract Checker inspects independent contractor agreements, master service agreements (MSAs), and client statements of work. It alerts contractors to dangerous terms including delayed payment windows (Net-90), infinite revisions, broad indemnification clauses, and premature copyright transfers.',
    best_practices: [
      'Ensure intellectual property (IP) transfer only occurs AFTER final payment is received in full.',
      'Check for kill-fee clauses that guarantee compensation if the client cancels mid-project.',
      'Watch out for non-compete clauses that prevent you from taking other clients in your industry.',
      'Limit liability exposure to the total contract amount rather than unlimited damages.',
    ],
    how_to_steps: [
      {
        name: 'Upload contract or MSA',
        text: 'Drop in your client proposal or draft agreement in PDF, DOCX, or text format.',
      },
      {
        name: 'Inspect payment & IP flags',
        text: 'Instantly view terms affecting payment timelines, revision counts, and ownership rights.',
      },
      {
        name: 'Copy counterparty negotiation points',
        text: 'Export suggested counter-proposals to ask your client before agreeing to terms.',
      },
    ],
    faqs: [
      {
        q: 'How does Skim check for payment timeline traps?',
        a: 'Skim detects payment clauses longer than Net-30, conditional payment clauses ("pay-when-paid"), and missing late fee provisions.',
      },
      {
        q: 'Will this tool protect my portfolio display rights?',
        a: 'Skim highlights whether the agreement restricts you from showcasing the completed work in your public portfolio or case studies.',
      },
    ],
    related_tools: ['nda-risk-scanner', 'employment-contract-reviewer'],
  },
  {
    slug: 'nda-risk-scanner',
    name: 'NDA & Confidentiality Scanner',
    meta_title: 'NDA Risk Scanner | Check Non-Disclosure Terms Free — Skim',
    meta_description: 'Analyze Non-Disclosure Agreements for one-sided terms, perpetual secrecy traps, and overly broad definitions of confidential data.',
    h1: 'NDA Risk Scanner | Catch One-Sided Secrecy Clauses Free',
    tagline: 'Review mutual vs unilateral NDAs, survival periods, and non-solicitation restrictions.',
    defaultRole: 'neutral',
    documentTypeName: 'Non-Disclosure Agreement (NDA)',
    introduction: 'The NDA Risk Scanner reviews mutual and unilateral confidentiality agreements. It identifies dangerous clauses like perpetual non-disclosure obligations, unreasonable non-solicitation covenants, broad definitions that encompass public information, and unbalanced liquidated damages.',
    best_practices: [
      'Verify if the NDA is mutual (bilateral) or unilateral (one-way).',
      'Look for standard confidentiality exclusions (publicly known info, independent development).',
      'Ensure the term length is defined (typically 2–3 years) rather than perpetual.',
      'Check for hidden non-solicitation or non-compete clauses smuggled into the NDA.',
    ],
    how_to_steps: [
      {
        name: 'Drop your NDA',
        text: 'Upload any standard or custom confidentiality agreement.',
      },
      {
        name: 'Check reciprocity',
        text: 'Instantly see if both parties have equal protections or if obligations are entirely one-sided.',
      },
      {
        name: 'Jump to survival clauses',
        text: 'Click flags to jump to exact clauses defining how long trade secrets remain binding.',
      },
    ],
    faqs: [
      {
        q: 'Why are perpetual NDAs considered risky?',
        a: 'Perpetual obligations create indefinite liability and make future employment or business ventures vulnerable to lawsuits years down the road.',
      },
      {
        q: 'Can Skim differentiate between mutual and unilateral NDAs?',
        a: 'Yes. Skim analyzes party definitions to identify whether both parties share confidential information or if only you are restricted.',
      },
    ],
    related_tools: ['freelance-contract-checker', 'employment-contract-reviewer'],
  },
  {
    slug: 'employment-contract-reviewer',
    name: 'Employment Contract & Offer Reviewer',
    meta_title: 'Employment Contract Reviewer | Non-Competes & IP — Skim',
    meta_description: 'Audit job offer letters and employment contracts for post-employment restrictions, IP assignments, and termination clauses.',
    h1: 'Employment Contract Reviewer | Check Job Terms & Traps Free',
    tagline: 'Know your rights regarding side projects, non-competes, severance, and at-will terms.',
    defaultRole: 'employee',
    documentTypeName: 'Employment Agreement & Job Offer',
    introduction: 'The Employment Contract Reviewer scans job offers, employment agreements, and invention assignment forms. It highlights broad inventions clauses that claim ownership over your personal off-hours side projects, overreaching non-compete covenants, and unvested equity forfeiture terms.',
    best_practices: [
      'Examine the Proprietary Information & Inventions Agreement (PIIA) for side project carve-outs.',
      'Check non-compete geographic scope and duration (note: non-competes are unenforceable in many states).',
      'Verify notice periods required for resignation and severance eligibility upon termination.',
      'Review bonus or equity vesting schedules and acceleration triggers upon company acquisition.',
    ],
    how_to_steps: [
      {
        name: 'Upload offer letter or contract',
        text: 'Drop in your PDF or Word employment agreement.',
      },
      {
        name: 'Review side-project & non-compete flags',
        text: 'Inspect flags with plain-English breakdowns of company claims over your IP and post-job freedom.',
      },
      {
        name: 'Prepare your counter-questions',
        text: 'Use the checklist to ask HR for reasonable amendments before signing.',
      },
    ],
    faqs: [
      {
        q: 'Does Skim flag clauses that claim ownership of my personal side projects?',
        a: 'Yes. Skim flags blanket IP assignment clauses that fail to exempt inventions created entirely on your own time without company equipment.',
      },
      {
        q: 'Are non-competes enforceable?',
        a: 'Enforceability depends on jurisdiction (e.g. banned in California, Minnesota). Skim highlights non-compete terms so you can assess their scope.',
      },
    ],
    related_tools: ['nda-risk-scanner', 'freelance-contract-checker'],
  },
  {
    slug: 'terms-of-service-summarizer',
    name: 'Terms of Service & Privacy Policy Summarizer',
    meta_title: 'Terms of Service Summarizer | Spot Data Traps Free — Skim',
    meta_description: 'Summarize dense Terms of Service and Privacy Policies. Detect mandatory arbitration, class-action waivers, and data selling.',
    h1: 'Terms of Service Summarizer | Read the Fine Print in Seconds',
    tagline: 'Discover what apps and software platforms do with your personal data and rights.',
    defaultRole: 'buyer',
    documentTypeName: 'Terms of Service & Privacy Policy',
    introduction: 'The Terms of Service Summarizer parses complex user agreements, SaaS subscriptions, and website privacy policies. It extracts key terms regarding recurring subscription renewals, forced binding arbitration, class-action waivers, and personal data sharing with third-party brokers.',
    best_practices: [
      'Check for mandatory binding arbitration clauses that prevent you from suing in court.',
      'Review class-action waivers that block collective legal claims.',
      'Examine whether the company retains rights to monetize or license your uploaded user content.',
      'Verify cancellation notice windows required to prevent auto-renewal charges.',
    ],
    how_to_steps: [
      {
        name: 'Paste or upload Terms of Service',
        text: 'Drop in a TXT, DOCX, or PDF export of any website terms or privacy policy.',
      },
      {
        name: 'Read the plain-language breakdown',
        text: 'See clear bullet points summarizing your rights, liabilities, and data sharing.',
      },
      {
        name: 'Review consumer risk flags',
        text: 'Identify hidden opt-outs for arbitration and recurring subscription billing terms.',
      },
    ],
    faqs: [
      {
        q: 'Can Skim summarize long 50-page privacy policies?',
        a: 'Yes. Skim analyzes up to 40,000 characters of dense terms and extracts the most consequential user protections and risks.',
      },
      {
        q: 'How does Skim handle forced arbitration clauses?',
        a: 'Skim flags arbitration clauses as High or Medium risk and highlights whether a 30-day opt-out letter procedure exists.',
      },
    ],
    related_tools: ['lease-agreement-analyzer', 'freelance-contract-checker'],
  },
]

export function getToolBySlug(slug) {
  return TOOLS.find((t) => t.slug === slug)
}

export function getAllToolSlugs() {
  return TOOLS.map((t) => t.slug)
}
