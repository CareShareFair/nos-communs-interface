import { type NextRequest, NextResponse } from 'next/server'

import { rondeLoginAsTarget } from '../../_lib/rondeLoginAs'

// Ronde's signed "sign in as" lands on the front's address; the API checks the signature.
export const dynamic = 'force-dynamic'

export const GET = (request: NextRequest) => {
  const target = rondeLoginAsTarget(
    process.env.NEXT_PUBLIC_API_URL,
    request.nextUrl.search
  )

  return target
    ? NextResponse.redirect(target, 302)
    : new NextResponse(null, { status: 404 })
}
