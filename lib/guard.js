import { NextResponse } from 'next/server'
import { BusyError } from './ai'

const HOUR = 60 * 60 * 1000
const memory = new Map()

// Each copy of the server counts on its own. The firewall rule in README.md is the limit that covers them all.
function allowed(key, limit) {
  const now = Date.now()
  if (memory.size > 5000) for (const [k, v] of memory) if (v.until < now) memory.delete(k)
  let entry = memory.get(key)
  if (!entry || entry.until < now) memory.set(key, (entry = { count: 0, until: now + HOUR }))
  return ++entry.count <= limit
}

const fail = (error, status) => NextResponse.json({ error }, { status })

// Wraps an AI route: JSON only, limited per visitor, and no internal details in errors.
export function guarded(name, perHour, handler) {
  return async function POST(req) {
    // Other websites can't send this type without permission, so they can't use up visitors' limits.
    if (!req.headers.get('content-type')?.startsWith('application/json')) return fail('Send JSON.', 415)

    const ip = req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
    if (!allowed(`${name}:${ip}`, perHour)) return fail('You’ve reached the hourly limit. Please try again later.', 429)

    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') return fail('That request couldn’t be read.', 400)
    try {
      const { error, status = 400, data } = await handler(body)
      return error ? fail(error, status) : NextResponse.json(data)
    } catch (err) {
      console.error(`${name} failed:`, err.message)
      return err instanceof BusyError
        ? fail('Skim has used up its free reviews for now. Please try again later.', 503)
        : fail('Skim couldn’t finish that. Please try again in a moment.', 502)
    }
  }
}
