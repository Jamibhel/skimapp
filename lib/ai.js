// Unified multi-provider AI engine for Skim (Gemini, Anthropic, OpenAI)

const GEMINI_MODELS = [
  'gemini-3.5-flash',
  'gemini-3.6-flash',
  'gemini-3.7-flash',
  'gemini-3.8-flash',
  'gemini-3.1-flash-lite',
]

export function getAvailableProvider() {
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_AI_KEY) {
    return {
      provider: 'gemini',
      apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_AI_KEY,
    }
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return { provider: 'anthropic', apiKey: process.env.ANTHROPIC_API_KEY }
  }
  if (process.env.OPENAI_API_KEY) {
    return { provider: 'openai', apiKey: process.env.OPENAI_API_KEY }
  }
  return null
}

const ANALYSIS_SCHEMA_PROMPT = `
You must respond with pure, valid JSON (no markdown fences, no explanatory text outside the JSON).
The JSON must follow this exact structure:
{
  "documentType": "Short label, e.g. Residential Lease, Freelance Agreement, NDA, Terms of Service",
  "parties": "Plain-English sentence identifying who the agreement is between",
  "summary": "1-2 plain-English sentences summarizing the purpose and scope",
  "letterGrade": "A+" | "A" | "B" | "C" | "D" | "F",
  "safetyScore": 85,
  "keyPoints": [
    {
      "label": "Short label, e.g. Term Length or Payment Schedule",
      "detail": "One plain-English sentence explaining the term",
      "sourceSnippet": "Exact verbatim excerpt (10-25 words) from document"
    }
  ],
  "flags": [
    {
      "severity": "high" | "medium" | "low",
      "title": "Short punchy title, e.g. 90-Day Auto-Renewal Trap",
      "explanation": "1-2 plain-English sentences explaining why this clause matters",
      "sourceSnippet": "Exact verbatim excerpt (10-30 words) from document",
      "recommendation": "Practical question or counter-proposal to ask"
    }
  ],
  "actionableChecklist": [
    "Practical step before signing, e.g. Inspect property before move-in"
  ],
  "counterProposalEmail": "A polite, professional email draft from the user's perspective requesting key redline modifications to high-risk clauses before signing.",
  "renewalReminder": {
    "hasRenewal": true,
    "noticeDays": 30,
    "reminderTitle": "Cancel Auto-Renewal Notice",
    "summary": "30-day advance notice required prior to annual renewal."
  }
}`

async function callGemini(prompt, isJson = true) {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_AI_KEY
  let lastError = null

  for (const model of GEMINI_MODELS) {
    try {
      const body = {
        contents: [{ parts: [{ text: prompt }] }],
      }
      if (isJson) {
        body.generationConfig = { responseMimeType: 'application/json' }
      }

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      )

      if (res.ok) {
        const data = await res.json()
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text
        if (text) return isJson ? JSON.parse(text) : text
      } else {
        const err = await res.text()
        lastError = new Error(`Gemini (${model}) ${res.status}: ${err}`)
      }
    } catch (e) {
      lastError = e
    }
  }

  throw lastError || new Error('All Gemini model endpoints failed.')
}

export async function runContractAnalysis({ text, role = 'neutral' }) {
  const roleInstruction = `Review perspective / lens: ${role}.`
  const errors = []

  // 1. Try Gemini if configured
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_AI_KEY
  if (geminiKey) {
    try {
      const prompt = `You are Skim, an expert legal contract analyzer.
${roleInstruction}
Analyze this contract and extract plain-language summary, key terms with verbatim source snippets, and risk flags.
${ANALYSIS_SCHEMA_PROMPT}

DOCUMENT TEXT:
${text}`
      return await callGemini(prompt, true)
    } catch (err) {
      console.warn('Gemini attempt failed, trying fallback provider:', err.message)
      errors.push(`Gemini: ${err.message}`)
    }
  }

  // 2. Try Anthropic if configured
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const CONTRACT_TOOL = {
        name: 'record_contract_analysis',
        description: 'Records structured analysis, summary, key terms, and risk flags.',
        input_schema: {
          type: 'object',
          properties: {
            documentType: { type: 'string' },
            parties: { type: 'string' },
            summary: { type: 'string' },
            keyPoints: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  detail: { type: 'string' },
                  sourceSnippet: { type: 'string' },
                },
                required: ['label', 'detail'],
              },
            },
            flags: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  severity: { type: 'string', enum: ['high', 'medium', 'low'] },
                  title: { type: 'string' },
                  explanation: { type: 'string' },
                  sourceSnippet: { type: 'string' },
                  recommendation: { type: 'string' },
                },
                required: ['severity', 'title', 'explanation'],
              },
            },
            actionableChecklist: { type: 'array', items: { type: 'string' } },
          },
          required: ['summary', 'keyPoints', 'flags', 'actionableChecklist'],
        },
      }

      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 3000,
          system: `You are Skim, an expert legal contract analyzer. ${roleInstruction}`,
          tools: [CONTRACT_TOOL],
          tool_choice: { type: 'tool', name: 'record_contract_analysis' },
          messages: [{ role: 'user', content: `Analyze this contract:\n\n${text}` }],
        }),
      })

      if (res.ok) {
        const data = await res.json()
        const toolCall = data.content?.find((b) => b.type === 'tool_use' && b.name === 'record_contract_analysis')
        if (toolCall?.input) return toolCall.input
      } else {
        const err = await res.text()
        errors.push(`Anthropic: ${err}`)
      }
    } catch (err) {
      console.warn('Anthropic attempt failed:', err.message)
      errors.push(`Anthropic: ${err.message}`)
    }
  }

  // 3. Try OpenAI if configured
  if (process.env.OPENAI_API_KEY) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: `You are Skim, an expert legal contract analyzer. ${roleInstruction} ${ANALYSIS_SCHEMA_PROMPT}` },
            { role: 'user', content: `Analyze this document:\n\n${text}` },
          ],
        }),
      })

      if (res.ok) {
        const data = await res.json()
        return JSON.parse(data.choices?.[0]?.message?.content)
      } else {
        const err = await res.text()
        errors.push(`OpenAI: ${err}`)
      }
    } catch (err) {
      console.warn('OpenAI attempt failed:', err.message)
      errors.push(`OpenAI: ${err.message}`)
    }
  }

  throw new Error(
    errors.length > 0
      ? `AI analysis failed: ${errors.join(' | ')}`
      : 'No AI provider API key found. Please check GEMINI_API_KEY or OPENAI_API_KEY in .env.local.'
  )
}

export async function runContractComparison({ textA, textB, role = 'neutral' }) {
  const active = getAvailableProvider()
  if (!active) {
    throw new Error('No AI API key found. Please check GEMINI_API_KEY or OPENAI_API_KEY in .env.local.')
  }

  const COMPARISON_SCHEMA_PROMPT = `
You must respond with pure, valid JSON (no markdown fences).
The JSON must follow this exact structure:
{
  "changeSummary": "2-3 plain-English sentences explaining primary differences",
  "riskShift": "improved" | "worsened" | "neutral",
  "riskShiftExplanation": "Plain-English explanation of why risk shifted",
  "addedClauses": [
    { "title": "Added term name", "explanation": "What it does", "severity": "high" | "medium" | "low" }
  ],
  "removedClauses": [
    { "title": "Removed term name", "impact": "What user loses" }
  ],
  "alteredClauses": [
    {
      "clauseName": "Clause title",
      "originalSummary": "How it read in Version A",
      "revisedSummary": "How it reads in Version B",
      "impact": "Practical difference",
      "severity": "high" | "medium" | "low"
    }
  ],
  "extractedDeadlines": [
    { "title": "Deadline title", "description": "Action required" }
  ],
  "negotiationAdvice": "1-2 practical recommendations"
}`

  const userContent = `=== VERSION A (ORIGINAL DRAFT) ===\n${textA}\n\n=== VERSION B (REVISED DRAFT) ===\n${textB}`

  if (active.provider === 'gemini') {
    const prompt = `You are Skim Diff, an expert legal contract redline reviewer. Reviewing through lens of: ${role}.
Compare Version A vs Version B and output redline analysis.
${COMPARISON_SCHEMA_PROMPT}

${userContent}`

    return await callGemini(prompt, true)
  }

  if (active.provider === 'anthropic') {
    const COMPARE_TOOL = {
      name: 'record_contract_comparison',
      description: 'Records redline analysis and risk shifts.',
      input_schema: {
        type: 'object',
        properties: {
          changeSummary: { type: 'string' },
          riskShift: { type: 'string', enum: ['improved', 'worsened', 'neutral'] },
          riskShiftExplanation: { type: 'string' },
          addedClauses: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, explanation: { type: 'string' }, severity: { type: 'string' } }, required: ['title', 'explanation', 'severity'] } },
          removedClauses: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, impact: { type: 'string' } }, required: ['title', 'impact'] } },
          alteredClauses: { type: 'array', items: { type: 'object', properties: { clauseName: { type: 'string' }, originalSummary: { type: 'string' }, revisedSummary: { type: 'string' }, impact: { type: 'string' }, severity: { type: 'string' } }, required: ['clauseName', 'originalSummary', 'revisedSummary', 'impact', 'severity'] } },
          extractedDeadlines: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, description: { type: 'string' } }, required: ['title', 'description'] } },
          negotiationAdvice: { type: 'string' },
        },
        required: ['changeSummary', 'riskShift', 'riskShiftExplanation', 'addedClauses', 'removedClauses', 'alteredClauses'],
      },
    }

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': active.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 2500,
        system: `You are Skim Diff, an expert legal contract redline reviewer. Reviewing through lens of: ${role}.`,
        tools: [COMPARE_TOOL],
        tool_choice: { type: 'tool', name: 'record_contract_comparison' },
        messages: [{ role: 'user', content: userContent }],
      }),
    })

    if (!res.ok) {
      const err = await res.text()
      throw new Error(`Anthropic Comparison Error (${res.status}): ${err}`)
    }

    const data = await res.json()
    const toolCall = data.content?.find((b) => b.type === 'tool_use' && b.name === 'record_contract_comparison')
    return toolCall.input
  }

  if (active.provider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${active.apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: `You are Skim Diff, an expert legal contract redline reviewer. Reviewing through lens of: ${role}. ${COMPARISON_SCHEMA_PROMPT}` },
          { role: 'user', content: userContent },
        ],
      }),
    })

    if (!res.ok) {
      const err = await res.text()
      throw new Error(`OpenAI Comparison Error (${res.status}): ${err}`)
    }

    const data = await res.json()
    return JSON.parse(data.choices?.[0]?.message?.content)
  }
}

export async function answerContractQuestion({ text, question }) {
  const active = getAvailableProvider()
  if (!active) {
    throw new Error('No AI API key found. Please check GEMINI_API_KEY or OPENAI_API_KEY in .env.local.')
  }

  const prompt = `You are Skim Assistant. Answer specific questions about this document in concise, plain English (2-4 sentences).
Ground your answer strictly in the document text. If not mentioned, say so clearly.

DOCUMENT TEXT:
${text}

QUESTION:
${question}`

  if (active.provider === 'gemini') {
    return await callGemini(prompt, false)
  }

  if (active.provider === 'anthropic') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': active.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 800,
        messages: [{ role: 'user', content: prompt }],
      }),
    })
    if (!res.ok) throw new Error(`Anthropic QA Error: ${res.status}`)
    const data = await res.json()
    return data.content?.[0]?.text || 'No answer generated.'
  }

  if (active.provider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${active.apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
      }),
    })
    if (!res.ok) throw new Error(`OpenAI QA Error: ${res.status}`)
    const data = await res.json()
    return data.choices?.[0]?.message?.content || 'No answer generated.'
  }
}