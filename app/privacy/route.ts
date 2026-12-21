import type { NextRequest } from 'next/server'

import { legalRedirect } from '../_lib/legalRedirect'

// The page now lives on the marketing site; see legalRedirect.
export const dynamic = 'force-dynamic'

export const GET = (request: NextRequest) => legalRedirect(request, 'privacy')
