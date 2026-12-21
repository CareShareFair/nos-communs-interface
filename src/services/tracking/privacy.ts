import type { AuthUser__UserFragment as User } from '@/graphql/api/generated'

/**
 * What PostHog (product analytics and error tracking) and Sentry (optional error tracking,
 * off unless a DSN is configured) are allowed to learn about a person.
 *
 * The privacy policy on www.communo.app describes these lists word for word: change one and
 * the policy must change with it. Chatwoot is deliberately out of scope — support keeps the
 * contact details it needs to reach people.
 *
 * - Both tools identify a person by the account UUID. Never by the API IRI: its last segment
 *   is the slug, which is built from the first and last name.
 * - PostHog person properties are an allowlist. The email address stays because the feature
 *   flags target accounts by email (e.g. internal rollout to @communo.app).
 * - Error reports (PostHog `$exception` events, Sentry events) have emails and person slugs
 *   masked out of their messages and URLs.
 * - URLs of the admin area (`/admin/…`) lose their query string and hash: the lists keep their
 *   search text and filter values there. The admin is also left out of session replay
 *   (`isAdminPath`, used by `PostHogAdminReplayGuard`).
 * - Sentry gets the UUID and nothing else.
 */

export const POSTHOG_PERSON_PROPERTIES = [
  'email',
  'email_domain',
  'language',
  'created_at',
  'circles_count',
] as const

type PostHogPersonProperty = (typeof POSTHOG_PERSON_PROPERTIES)[number]
type PostHogPersonProperties = Record<
  PostHogPersonProperty,
  string | number | null
>

/**
 * Keys that never leave the browser on a PostHog event, whatever the caller passes: contact
 * details, profile fields, and references to other people (user IRIs carry their name).
 */
export const PERSONAL_EVENT_PROPERTIES: ReadonlySet<string> = new Set([
  'email',
  'user_email',
  'name',
  'fullname',
  'firstname',
  'lastname',
  'first_name',
  'last_name',
  'phone',
  'phone_number',
  'phoneNumber',
  'country_code',
  'address',
  'street_address',
  'streetAddress',
  'city',
  'gender',
  'birth_date',
  'birthDate',
  'birthdate',
  'avatar_url',
  'bio',
  'login_hint',
  'loginHint',
  'ip',
  'ip_address',
  'user_id',
  'owner_id',
  'main_owner_id',
  'material_owner_id',
  'original_owner_id',
  'community_address',
  'community_description',
  'network_description',
])

/** Properties PostHog uses to tie events together; rewriting them would split people. */
const IDENTITY_PROPERTIES: ReadonlySet<string> = new Set([
  'distinct_id',
  '$anon_distinct_id',
  '$device_id',
  '$user_id',
  '$session_id',
  '$window_id',
  'alias',
  'token',
])

/** Lowercased domain of an email address, or null when it is not a usable address. */
export function emailDomain(email: string | null | undefined): string | null {
  if (!email) return null
  const at = email.lastIndexOf('@')
  if (at < 0) return null
  const domain = email
    .slice(at + 1)
    .trim()
    .toLowerCase()
  return domain || null
}

/** The account UUID, the only identifier PostHog and Sentry receive. */
export function pseudonymousId(user: Pick<User, '_Id'>): string | null {
  return user._Id || null
}

/** True for the distinct ids sent before the switch to UUIDs (`/users/<first-last>`). */
export function isLegacyDistinctId(distinctId: string | null | undefined) {
  return Boolean(distinctId?.startsWith('/users/'))
}

export function buildPostHogPersonProperties(
  user: User
): PostHogPersonProperties {
  return {
    email: user.email,
    email_domain: emailDomain(user.email),
    language: user.settings?.language ?? null,
    created_at: user.createdAt ?? null,
    circles_count: user.circleMemberships?.edges?.length ?? 0,
  }
}

/** True for a path of the admin area: `/admin` itself and everything under it. */
export function isAdminPath(pathname: string): boolean {
  return /^\/admin(?:[/?#]|$)/i.test(pathname)
}

/**
 * A value that is an admin URL from its first character. Everything from the query string on
 * goes, raw spaces included: a decoded `?q=jean dupont` must not leave `dupont` behind.
 */
const ADMIN_URL_AT_START =
  /^((?:https?:\/\/[^\s/?#"'<>]+)?\/admin(?:\/[^?#]*)?)[?#][\s\S]*$/i

/**
 * An admin URL quoted inside a longer text, such as the error message of a failed navigation.
 * The first group is what precedes it, so that `/c/tools/admin?tab=1` is left alone: its path
 * does not start with `/admin`.
 */
const ADMIN_URL_IN_TEXT =
  /(^|[^\w/.:@%~+-])((?:https?:\/\/[^\s/?#"'<>]+)?\/admin(?:\/[^\s?#"'<>]*)?)[?#][^\s"'<>]*/gi

/** The same URL as a parameter of another one: `/login?from=%2Fadmin%2Fusers%3Fq%3D…`. */
const ADMIN_URL_AS_PARAMETER =
  /(=(?:https?%3A%2F%2F(?:(?!%2F)[^&#\s"'<>])+)?%2Fadmin(?:%2F(?:(?!%3F|%23)[^&#\s"'<>])*)?)(?:%3F|%23)[^&#\s"'<>]*/gi

/**
 * Drops the query string and the hash of every URL whose path is in the admin area. The admin
 * lists keep their whole state there (`?q=dupont&f=email.contains.…`): fragments of names and
 * e-mail addresses. They are dropped whole rather than parameter by parameter, so that a
 * parameter added to a list later is covered without anyone remembering this file.
 */
function stripAdminQueries(value: string): string {
  return value
    .replace(ADMIN_URL_AT_START, '$1')
    .replace(ADMIN_URL_IN_TEXT, '$1$2')
    .replace(ADMIN_URL_AS_PARAMETER, '$1')
}

/**
 * Makes a path or URL safe to send:
 * - the slug of a person (`/user/jean-dupont`, `/admin/users/…`, the `/users/…` IRI) becomes a
 *   placeholder: those slugs are names;
 * - an admin URL loses its query string and hash (see `stripAdminQueries`).
 */
export function maskPersonalPaths(value: string): string {
  return stripAdminQueries(value).replace(
    /(\/(?:admin\/)?users?\/)[^/?#\s"']+/g,
    '$1:slug'
  )
}

type Properties = Record<string, unknown>

/** Also matches the URL-encoded form found in query strings (`%40`). */
const EMAIL_PATTERN = /[A-Z0-9._%+-]+(?:@|%40)[A-Z0-9.-]+\.[A-Z]{2,}/gi

/**
 * Masks the personal data an error message picks up by accident: email addresses (a rejected
 * sign-up, a unique constraint) and person slugs in paths. Same rule as the API's
 * `PersonalDataMasker`.
 */
export function maskPersonalData(value: string): string {
  return maskPersonalPaths(value.replace(EMAIL_PATTERN, '[email]'))
}

/** Masks the message of each exception of a PostHog `$exception_list`. */
export function scrubExceptionList(list: unknown): unknown {
  if (!Array.isArray(list)) return list
  return list.map((exception: unknown) => {
    if (!exception || typeof exception !== 'object') return exception
    const { value } = exception as { value?: unknown }
    return typeof value === 'string'
      ? { ...exception, value: maskPersonalData(value) }
      : exception
  })
}

/**
 * Error-report properties, wherever they are captured (browser or Next.js server): exception
 * messages, extra context (lists included) and every URL or path, masked. Identity keys are
 * left alone, as everywhere.
 */
export function scrubExceptionProperties(properties: Properties): Properties {
  const mask = (value: unknown): unknown =>
    typeof value === 'string'
      ? maskPersonalData(value)
      : Array.isArray(value)
        ? value.map(mask)
        : value
  const scrubbed: Properties = {}
  for (const [key, value] of Object.entries(properties)) {
    scrubbed[key] =
      key === '$exception_list'
        ? scrubExceptionList(value)
        : IDENTITY_PROPERTIES.has(key)
          ? value
          : mask(value)
  }
  return scrubbed
}

function looksLikeUrl(value: string) {
  return value.startsWith('/') || /^https?:\/\//.test(value)
}

/** Nesting followed when cleaning an event; deeper values are dropped. */
const MAX_DEPTH = 4

function isPlainObject(value: unknown): value is Properties {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.getPrototypeOf(value) === Object.prototype
  )
}

/**
 * Text that quotes URLs without being one: autocapture's `$elements_chain`
 * (`a.chakra-link:href="/admin/users?q=…"nth-child="1"…`) starts with a tag name, and is sent
 * on every autocapture even when `$elements` is not.
 */
const URL_CARRYING_TEXT_PROPERTIES = new Set(['$elements_chain'])

function maskUrlLike(value: unknown, key?: string, depth = 0): unknown {
  if (depth >= MAX_DEPTH) return undefined
  if (typeof value === 'string') {
    if (key !== undefined && URL_CARRYING_TEXT_PROPERTIES.has(key)) {
      return maskPersonalPaths(value)
    }
    return (key === undefined || !IDENTITY_PROPERTIES.has(key)) &&
      looksLikeUrl(value)
      ? maskPersonalPaths(value)
      : value
  }
  // Lists of IRIs or paths (`ownerIris: ['/users/…']`) carry slugs too.
  if (Array.isArray(value)) {
    return value.map((item) => maskUrlLike(item, undefined, depth + 1))
  }
  // A nested object gets the same rules as the top level: a form state passed whole once sent
  // the email, name and address typed at sign-up.
  if (isPlainObject(value)) return sanitizeEventProperties(value, depth + 1)
  return value
}

function pickPersonProperties(properties: unknown): Properties | undefined {
  if (!properties || typeof properties !== 'object') return undefined
  const allowed = new Set<string>(POSTHOG_PERSON_PROPERTIES)
  const picked: Properties = {}
  for (const [key, value] of Object.entries(properties as Properties)) {
    // `$`-prefixed keys are PostHog's own (browser, initial referrer…), not ours to drop.
    if (!key.startsWith('$') && !allowed.has(key)) continue
    picked[key] =
      typeof value === 'string' && looksLikeUrl(value)
        ? maskPersonalPaths(value)
        : value
  }
  return picked
}

function sanitizeEventProperties(
  properties: Properties,
  depth = 0
): Properties {
  const sanitized: Properties = {}
  for (const [key, value] of Object.entries(properties)) {
    if (PERSONAL_EVENT_PROPERTIES.has(key)) continue
    if (depth === 0 && (key === '$set' || key === '$set_once')) {
      sanitized[key] = pickPersonProperties(value)
      continue
    }
    // `$heatmap_data` is keyed by the URL of the page: a key can carry what a value can.
    const safeKey = looksLikeUrl(key) ? maskPersonalPaths(key) : key
    const safeValue = maskUrlLike(value, key, depth)
    const merged = sanitized[safeKey]
    // Two URLs that only differed by what was masked are now one key: keep both lists.
    sanitized[safeKey] =
      Array.isArray(merged) && Array.isArray(safeValue)
        ? [...merged, ...safeValue]
        : safeValue
  }
  return sanitized
}

interface PostHogCaptureResult {
  event: string
  properties: Properties
  $set?: Properties
  $set_once?: Properties
}

/**
 * PostHog `before_send` hook: the last stop before anything is sent, autocapture and exception
 * autocapture included. Enforces the person-property allowlist, drops personal keys from event
 * properties, and masks error messages.
 * Session replay snapshots are left alone; the recorder masks them (see `providers.tsx`).
 */
export function sanitizePostHogEvent<T extends PostHogCaptureResult>(
  result: T | null
): T | null {
  if (!result || result.event === '$snapshot') return result
  const properties = sanitizeEventProperties(result.properties ?? {})
  return {
    ...result,
    properties:
      result.event === '$exception'
        ? scrubExceptionProperties(properties)
        : properties,
    ...(result.$set ? { $set: pickPersonProperties(result.$set) } : {}),
    ...(result.$set_once
      ? { $set_once: pickPersonProperties(result.$set_once) }
      : {}),
  } as T
}

export function toSentryUser(user: Pick<User, '_Id'>): { id: string } | null {
  const id = pseudonymousId(user)
  return id ? { id } : null
}

interface SentryLikeEvent {
  user?: { id?: string | number } | null
  request?: { url?: string }
  breadcrumbs?: Array<{ message?: string; data?: Record<string, unknown> }>
  contexts?: Record<string, unknown> | null
}

/**
 * Sentry `beforeSend` hook: keeps the account UUID as the only user field, and masks person
 * slugs in the request URL and the navigation breadcrumbs.
 */
export function scrubSentryEvent<T extends SentryLikeEvent>(event: T): T {
  const { user, request, breadcrumbs, contexts } = event
  const scrubbed: SentryLikeEvent = { ...event }

  if (user) {
    scrubbed.user = user.id !== undefined ? { id: user.id } : undefined
  }
  if (request?.url) {
    scrubbed.request = { ...request, url: maskPersonalPaths(request.url) }
  }
  if (breadcrumbs) {
    scrubbed.breadcrumbs = breadcrumbs.map((breadcrumb) => ({
      ...breadcrumb,
      ...(breadcrumb.message
        ? { message: maskPersonalPaths(breadcrumb.message) }
        : {}),
      ...(breadcrumb.data
        ? {
            data: Object.fromEntries(
              Object.entries(breadcrumb.data).map(([key, value]) => [
                key,
                typeof value === 'string' ? maskPersonalPaths(value) : value,
              ])
            ),
          }
        : {}),
    }))
  }
  if (contexts && 'user_details' in contexts) {
    const { user_details: _dropped, ...rest } = contexts
    scrubbed.contexts = rest
  }

  return scrubbed as T
}
