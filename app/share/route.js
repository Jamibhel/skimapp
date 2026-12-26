import { NextResponse } from 'next/server'

// public/sw.js normally handles shared files on the phone. If it isn't running yet, open Skim without them.
export const POST = (request) => NextResponse.redirect(new URL('/?shared=1', request.url), 303)
export const GET = (request) => NextResponse.redirect(new URL('/', request.url))
