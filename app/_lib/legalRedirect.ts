import { type NextRequest, NextResponse } from 'next/server'

import { buildWebLegalUrl, type WebLegalPage } from '@/config/externalLinks'

/** Cookie the i18next language detector caches the UI language in. */
const LANGUAGE_COOKIE = 'i18next'

/**
 * The reader's language: the one picked in the app (cached by i18next in a
 * cookie), else the browser's preferred one. Only its primary subtag matters.
 */
export const requestLocale = (request: NextRequest): string | undefined =>
  request.cookies.get(LANGUAGE_COOKIE)?.value ??
  request.headers.get('accept-language')?.split(',')[0]?.trim()

/**
 * The legal pages moved to the marketing site. The app keeps `/privacy` and
 * `/terms` so old links (emails, OAuth consent screens, bookmarks) still land
 * on them. Temporary redirect: the target depends on the reader's language.
 */
export const legalRedirect = (
  request: NextRequest,
  page: WebLegalPage
): NextResponse =>
  NextResponse.redirect(
    buildWebLegalUrl(
      process.env.NEXT_PUBLIC_WEB_URL,
      page,
      requestLocale(request)
    ),
    307
  )
