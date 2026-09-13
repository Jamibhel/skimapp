# Skim

Drop in a contract, lease, or terms of service — get the key points and any
red flags back in plain language. PDF/DOCX/TXT supported.

## How it works

- Text extraction (`pdf.js`, `mammoth.js`) happens entirely in the browser —
  the raw file never leaves the user's machine.
- The extracted **text** is sent to `/api/analyze`, a server route that calls
  the Claude API with your key and returns structured JSON (summary, key
  points, flagged clauses).
- The API key lives only on the server (`ANTHROPIC_API_KEY`), never shipped
  to the client.

## Local setup

```bash
npm install
cp .env.example .env.local   # then paste in your key
npm run dev
```

Get a key at [console.anthropic.com](https://console.anthropic.com/settings/keys).
Open [http://localhost:3000](http://localhost:3000).

## Deploying

Works on any platform that runs Next.js (Vercel, Cloudflare Pages via
`@cloudflare/next-on-pages`, Render, Fly.io, your own Node server). The only
required setup step anywhere you deploy: set the `ANTHROPIC_API_KEY`
environment variable in that platform's dashboard.

**Vercel** (simplest path):

```bash
npm i -g vercel
vercel
# then in the Vercel dashboard: Project Settings → Environment Variables
# add ANTHROPIC_API_KEY, redeploy
```

## Before this goes in front of real users

- **Rate limiting.** `app/api/analyze/route.js` has a basic in-memory limiter
  (20 requests/hour per IP). It resets on cold starts and isn't shared across
  serverless instances, so treat it as a placeholder — swap in Upstash Redis
  or Vercel KV for anything with real traffic.
- **Large documents.** Text is truncated at ~40,000 characters before being
  sent for analysis. Very long contracts will only be analyzed up through
  that point — consider chunking + multiple calls, or surfacing a warning in
  the UI when truncation happens.
- **Scanned PDFs.** `pdf.js` extracts embedded text only. A scanned/image-only
  PDF will come back empty and the app will show an error. Add OCR (e.g. via
  Tesseract.js) if that's a common case for your users.
- **Cost.** Each analysis is one Claude API call. Keep an eye on usage in the
  [Anthropic Console](https://console.anthropic.com) as traffic grows, and
  consider caching results for identical documents.

## Project structure

```
app/
  layout.js          — fonts + pdf.js/mammoth script tags
  page.js             — the UI (upload, loading, results states)
  globals.css         — design system
  api/analyze/route.js — server route that calls the Claude API
```
