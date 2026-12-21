import { getShortLanguage } from '@utils/language'

import { ensureOidcUserFreshForApi } from '@/auth/ensureOidcUserFreshForApi'
import { env } from '@/config/env'
import i18n from '@/translations'

/**
 * Sending a network's manager to the subscription portal, signed in.
 *
 * The portal is another site, where licences are priced and paid. It has no session of its own
 * yet; the API parks this browser's refresh token behind a short-lived, single-use key and hands
 * back the portal URL carrying that key, the same way a dedicated space receives a session. The
 * refresh token travels in the request body, never in a URL.
 *
 * The portal opens in the app's language, sent along as `locale`: left to itself, it would
 * follow the browser's, which may differ from the one the person chose in the app.
 *
 * A self-hosted instance has no portal: the API answers 404 and the card shows no way in.
 */
export type PortalUnavailableReason =
  | 'noSession'
  | 'unavailable'
  | 'forbidden'
  | 'error'

export type LicensingPortalHandoff =
  | { ok: true; url: string }
  | { ok: false; reason: PortalUnavailableReason }

type Session = { accessToken: string; refreshToken: string } | null

const currentSession = async (): Promise<Session> => {
  const user = await ensureOidcUserFreshForApi({
    source: 'isGranted',
    operationName: null,
  })

  return user?.access_token && user.refresh_token
    ? { accessToken: user.access_token, refreshToken: user.refresh_token }
    : null
}

/** The app's current language as a short code (`fr`, `en`). */
const currentLocale = (): string =>
  getShortLanguage(i18n.resolvedLanguage ?? i18n.language ?? 'fr')

/** Asks the API for the portal URL of `networkIri`, carrying this session and language. */
export const requestLicensingPortalHandoff = async (
  networkIri: string,
  session: () => Promise<Session> = currentSession,
  locale: string = currentLocale()
): Promise<LicensingPortalHandoff> => {
  const tokens = await session().catch(() => null)
  if (!tokens) {
    return { ok: false, reason: 'noSession' }
  }

  try {
    const response = await fetch(`${env.API_URL}/licensing/portal/handoff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens.accessToken}`,
      },
      body: JSON.stringify({
        network: networkIri,
        refreshToken: tokens.refreshToken,
        locale,
      }),
    })

    if (response.status === 404) {
      return { ok: false, reason: 'unavailable' }
    }
    if (response.status === 401 || response.status === 403) {
      return { ok: false, reason: 'forbidden' }
    }
    if (!response.ok) {
      return { ok: false, reason: 'error' }
    }

    const json = (await response.json()) as { url?: string }

    return json.url
      ? { ok: true, url: json.url }
      : { ok: false, reason: 'error' }
  } catch {
    return { ok: false, reason: 'error' }
  }
}

/**
 * Takes the browser to the portal. Resolves only when it could not: on success the page is
 * already being left, and the caller keeps its "opening" state until then.
 */
export const openLicensingPortal = async (
  networkIri: string
): Promise<LicensingPortalHandoff> => {
  const handoff = await requestLicensingPortalHandoff(networkIri)
  if (handoff.ok) {
    window.location.assign(handoff.url)
  }

  return handoff
}
