import * as Sentry from '@sentry/react'
import { describe, expect, it, vi } from 'vitest'

import {
  buildPostHogPersonProperties,
  isAdminPath,
  maskPersonalData,
  maskPersonalPaths,
  POSTHOG_PERSON_PROPERTIES,
  sanitizePostHogEvent,
  scrubExceptionProperties,
  scrubSentryEvent,
} from './privacy'
import { SentryService } from './sentry'

vi.mock('@sentry/react', () => ({
  setUser: vi.fn(),
  setContext: vi.fn(),
}))

const UUID = '0198a2b4-7c1e-7d3a-9f00-000000000001'

/** A user with every personal field filled, so a leak of any of them shows up. */
const user = {
  _Id: UUID,
  id: '/users/camille-martin',
  slug: 'camille-martin',
  firstname: 'Camille',
  lastname: 'Martin',
  fullname: 'Camille Martin',
  email: 'camille.martin@ville-x.fr',
  phoneNumber: { countryCode: 33, nationalNumber: '612345678' },
  birthDate: '1990-04-12',
  bio: 'Habite rue des Lilas',
  streetAddress: '12 rue des Lilas',
  city: 'Nantes',
  country: 'FR',
  gender: 'female',
  roles: ['ROLE_USER'],
  createdAt: '2026-01-02T10:00:00+00:00',
  settings: { language: 'fr' },
  avatar: { contentUrl: 'https://cdn.example/avatar.jpg' },
  circleMemberships: {
    edges: [{ node: { circle: { name: 'Jardin des Martin' } } }],
  },
} as any

/** Values that must never reach PostHog or Sentry, whatever key carries them. */
const PERSONAL_VALUES = [
  'Camille',
  'Martin',
  'camille-martin',
  '612345678',
  '1990-04-12',
  'rue des Lilas',
  'Nantes',
  'female',
  'avatar.jpg',
  'Jardin des Martin',
]

const leaks = (payload: unknown, allowed: string[] = []) =>
  PERSONAL_VALUES.filter((value) => !allowed.includes(value)).filter((value) =>
    JSON.stringify(payload).includes(value)
  )

describe('PostHog person properties', () => {
  it('only carry the allowlisted keys', () => {
    expect(Object.keys(buildPostHogPersonProperties(user)).sort()).toEqual(
      [...POSTHOG_PERSON_PROPERTIES].sort()
    )
  })

  it('keep the email (feature-flag targeting) and nothing else personal', () => {
    const properties = buildPostHogPersonProperties(user)

    expect(properties).toEqual({
      email: 'camille.martin@ville-x.fr',
      email_domain: 'ville-x.fr',
      language: 'fr',
      created_at: '2026-01-02T10:00:00+00:00',
      circles_count: 1,
    })
    // The address contains the name; that is the one accepted exception.
    expect(leaks({ ...properties, email: undefined })).toEqual([])
  })
})

describe('sanitizePostHogEvent (before_send)', () => {
  it('drops non-allowlisted keys from $set and $set_once, top level or nested', () => {
    const result = sanitizePostHogEvent({
      uuid: 'e-1',
      event: '$identify',
      properties: {
        distinct_id: UUID,
        $set: { name: 'Camille Martin', phone: '612345678', email: 'a@b.fr' },
      },
      $set: {
        email: 'camille.martin@ville-x.fr',
        name: 'Camille Martin',
        city: 'Nantes',
        gender: 'female',
        $browser: 'Firefox',
      },
      $set_once: { birthdate: '1990-04-12', $initial_os: 'Linux' },
    })

    expect(result?.$set).toEqual({
      email: 'camille.martin@ville-x.fr',
      $browser: 'Firefox',
    })
    expect(result?.$set_once).toEqual({ $initial_os: 'Linux' })
    expect(result?.properties.$set).toEqual({ email: 'a@b.fr' })
    expect(leaks(result)).toEqual([])
  })

  it('strips personal keys from event properties and keeps usage data', () => {
    const result = sanitizePostHogEvent({
      uuid: 'e-2',
      event: 'community_created',
      properties: {
        distinct_id: UUID,
        community_type: 'association',
        community_address: '12 rue des Lilas, Nantes',
        community_description: 'Habite rue des Lilas',
        user_id: '/users/camille-martin',
        owner_id: '/users/camille-martin',
        email: 'camille.martin@ville-x.fr',
        fullname: 'Camille Martin',
        has_logo: true,
      },
    })

    expect(result?.properties).toEqual({
      distinct_id: UUID,
      community_type: 'association',
      has_logo: true,
    })
  })

  it('masks person slugs in URLs and paths', () => {
    const result = sanitizePostHogEvent({
      uuid: 'e-3',
      event: '$pageview',
      properties: {
        $current_url: 'https://communo.app/user/camille-martin?tab=materials',
        $pathname: '/admin/users/camille-martin',
        $referrer: 'https://communo.app/user/camille-martin',
      },
    })

    expect(result?.properties).toEqual({
      $current_url: 'https://communo.app/user/:slug?tab=materials',
      $pathname: '/admin/users/:slug',
      $referrer: 'https://communo.app/user/:slug',
    })
  })

  it('never rewrites identity keys, which would split people', () => {
    const result = sanitizePostHogEvent({
      uuid: 'e-4',
      event: '$identify',
      properties: { distinct_id: UUID, $anon_distinct_id: 'anon-1' },
    })

    expect(result?.properties).toEqual({
      distinct_id: UUID,
      $anon_distinct_id: 'anon-1',
    })
  })

  it('passes null and replay snapshots through', () => {
    expect(sanitizePostHogEvent(null)).toBeNull()
    const snapshot = {
      uuid: 'e-5',
      event: '$snapshot',
      properties: { $snapshot_data: [] },
    }
    expect(sanitizePostHogEvent(snapshot)).toBe(snapshot)
  })
})

describe('Sentry', () => {
  it('sets the account UUID as the only user field', () => {
    SentryService.setUser(user)

    expect(Sentry.setUser).toHaveBeenCalledWith({ id: UUID })
    expect(Sentry.setContext).not.toHaveBeenCalled()
  })

  it('scrubs every user field but the id from outgoing events', () => {
    const event = scrubSentryEvent({
      user: {
        id: UUID,
        email: 'camille.martin@ville-x.fr',
        username: 'camille-martin',
        ip_address: '203.0.113.7',
      } as { id: string },
      request: { url: 'https://communo.app/user/camille-martin' },
      breadcrumbs: [
        {
          message: 'navigate',
          data: { from: '/user/camille-martin', to: '/pooling' },
        },
      ],
      contexts: { user_details: { fullname: 'Camille Martin' }, os: {} },
    })

    expect(event.user).toEqual({ id: UUID })
    expect(event.request?.url).toBe('https://communo.app/user/:slug')
    expect(event.breadcrumbs?.[0].data).toEqual({
      from: '/user/:slug',
      to: '/pooling',
    })
    expect(event.contexts).toEqual({ os: {} })
    expect(leaks(event)).toEqual([])
    expect(JSON.stringify(event)).not.toContain('@')
    expect(JSON.stringify(event)).not.toContain('203.0.113.7')
  })
})

describe('maskPersonalPaths', () => {
  it('leaves other routes alone', () => {
    expect(maskPersonalPaths('/pooling/perceuse-bosch')).toBe(
      '/pooling/perceuse-bosch'
    )
    expect(maskPersonalPaths('/my/materials')).toBe('/my/materials')
  })
})

describe('PostHog error reports', () => {
  it('mask emails and person slugs in exception messages, context and URLs', () => {
    const result = sanitizePostHogEvent({
      uuid: 'e-6',
      event: '$exception',
      properties: {
        distinct_id: UUID,
        $exception_list: [
          {
            type: 'ApolloError',
            value:
              'Key (email)=(camille.martin@ville-x.fr) already exists for /users/camille-martin',
            stacktrace: { type: 'raw', frames: [] },
          },
        ],
        $exception_level: 'error',
        $current_url: 'https://communo.app/user/camille-martin',
        graphQLErrorMessages: ['No account for camille.martin%40ville-x.fr'],
        ownerIris: ['/users/camille-martin', '/circles/jardin'],
        level: 'warning',
      },
    })

    expect(result?.properties.$exception_list).toEqual([
      {
        type: 'ApolloError',
        value: 'Key (email)=([email]) already exists for /users/:slug',
        stacktrace: { type: 'raw', frames: [] },
      },
    ])
    expect(result?.properties.graphQLErrorMessages).toEqual([
      'No account for [email]',
    ])
    expect(result?.properties.ownerIris).toEqual([
      '/users/:slug',
      '/circles/jardin',
    ])
    expect(result?.properties.distinct_id).toBe(UUID)
    expect(leaks(result)).toEqual([])
    expect(JSON.stringify(result)).not.toContain('ville-x.fr')
  })

  it('are masked the same way on the Next.js server', () => {
    const properties = scrubExceptionProperties({
      $pathname: '/user/camille-martin',
      $exception_message: 'Unknown user camille.martin@ville-x.fr',
      $session_id: 'session-1',
    })

    expect(properties).toEqual({
      $pathname: '/user/:slug',
      $exception_message: 'Unknown user [email]',
      $session_id: 'session-1',
    })
  })

  it('leave other events’ free text alone', () => {
    const result = sanitizePostHogEvent({
      uuid: 'e-7',
      event: 'search_performed',
      properties: { query: 'perceuse', ownerIris: ['/users/camille-martin'] },
    })

    expect(result?.properties).toEqual({
      query: 'perceuse',
      ownerIris: ['/users/:slug'],
    })
  })
})

describe('nested event properties', () => {
  it('get the same rules as the top level, so a form state passed whole leaks nothing', () => {
    const result = sanitizePostHogEvent({
      uuid: 'e-8',
      event: 'registration_failed',
      properties: {
        step: 'preferences',
        state: {
          credentials: { email: 'camille.martin@ville-x.fr' },
          personalInformations: {
            firstname: 'Camille',
            lastname: 'Martin',
            phone: '612345678',
          },
          location: { city: 'Nantes', address: '12 rue des Lilas' },
          profile: '/users/camille-martin',
        },
      },
    })

    expect(result?.properties.step).toBe('preferences')
    expect(result?.properties.state).toEqual({
      credentials: {},
      personalInformations: {},
      location: {},
      profile: '/users/:slug',
    })
    expect(leaks(result)).toEqual([])
  })

  it('drops what is nested too deep to check', () => {
    const result = sanitizePostHogEvent({
      uuid: 'e-9',
      event: 'x',
      properties: { a: { b: { c: { d: { e: 'deep' } } } } },
    })

    expect(JSON.stringify(result)).not.toContain('deep')
  })
})

describe('maskPersonalData', () => {
  it('masks emails, URL-encoded ones included, and person slugs', () => {
    expect(
      maskPersonalData(
        'camille.martin@ville-x.fr, a%40b.fr on /admin/users/camille-martin'
      )
    ).toBe('[email], [email] on /admin/users/:slug')
  })
})

/**
 * The admin lists keep their state in the URL: search text and filter values are fragments of
 * names and e-mail addresses. Nothing after the path of an admin URL may leave the browser.
 */
describe('admin URLs', () => {
  /** What an admin typed in a list, as the URL carries it. */
  const LIST_STATE =
    'q=dupont&f=email.contains.camille.martin%40ville-x.fr&f=lastname.contains.Martin&sort=-createdAt&page=2&peek=0198a2b4'
  const TYPED = ['dupont', 'camille', 'Martin', 'ville-x', 'contains', 'peek']

  const typed = (payload: unknown) =>
    TYPED.filter((value) => JSON.stringify(payload).includes(value))

  it('recognises the admin area by its path', () => {
    expect(isAdminPath('/admin')).toBe(true)
    expect(isAdminPath('/admin/')).toBe(true)
    expect(isAdminPath('/admin/users')).toBe(true)
    expect(isAdminPath('/admin/networks/ville-x/edit')).toBe(true)

    expect(isAdminPath('/')).toBe(false)
    expect(isAdminPath('/administration')).toBe(false)
    expect(isAdminPath('/c/admin')).toBe(false)
    expect(isAdminPath('/c/jardin/admin')).toBe(false)
  })

  it('lose their query string and hash, absolute or relative', () => {
    expect(
      maskPersonalPaths(`https://communo.app/admin/users?${LIST_STATE}`)
    ).toBe('https://communo.app/admin/users')
    expect(maskPersonalPaths(`/admin/users?${LIST_STATE}`)).toBe('/admin/users')
    expect(maskPersonalPaths('/admin?q=dupont')).toBe('/admin')
    expect(maskPersonalPaths('/admin/?q=dupont')).toBe('/admin/')
    expect(maskPersonalPaths('/admin/bookings#dupont')).toBe('/admin/bookings')
    expect(maskPersonalPaths('/admin/bookings?q=dupont#top')).toBe(
      '/admin/bookings'
    )
    expect(
      maskPersonalPaths('http://ville-x.communo.local:3000/admin/users?q=d')
    ).toBe('http://ville-x.communo.local:3000/admin/users')
  })

  it('lose it even when the query was decoded and holds spaces or quotes', () => {
    expect(maskPersonalPaths('/admin/users?q=camille martin&page=2')).toBe(
      '/admin/users'
    )
    expect(maskPersonalPaths(`/admin/users?q=l'hôte dupont`)).toBe(
      '/admin/users'
    )
  })

  it('still get the slug of a person masked', () => {
    expect(
      maskPersonalPaths('/admin/users/camille-martin/edit?tab=dupont')
    ).toBe('/admin/users/:slug/edit')
  })

  it('are the only ones to lose their query string', () => {
    expect(maskPersonalPaths('/pooling?q=perceuse&page=2')).toBe(
      '/pooling?q=perceuse&page=2'
    )
    expect(maskPersonalPaths('https://communo.app/?utm_source=mail')).toBe(
      'https://communo.app/?utm_source=mail'
    )
    // The path has to start with `/admin`, as a whole segment.
    expect(maskPersonalPaths('/administration?q=dupont')).toBe(
      '/administration?q=dupont'
    )
    expect(maskPersonalPaths('/c/jardin/admin?tab=members')).toBe(
      '/c/jardin/admin?tab=members'
    )
    expect(
      maskPersonalPaths('https://communo.app/c/jardin/admin?tab=members')
    ).toBe('https://communo.app/c/jardin/admin?tab=members')
  })

  it('are cleaned when another URL carries them as a parameter', () => {
    // What `RequireAuth` navigates to when the session of an admin has expired.
    const from = encodeURIComponent(`/admin/users?${LIST_STATE}`)

    expect(maskPersonalPaths(`https://communo.app/login?from=${from}`)).toBe(
      'https://communo.app/login?from=%2Fadmin%2Fusers'
    )
    expect(maskPersonalPaths(`/login?from=${from}&lang=fr`)).toBe(
      '/login?from=%2Fadmin%2Fusers&lang=fr'
    )
    expect(maskPersonalPaths('/login?from=/admin/users?q=dupont')).toBe(
      '/login?from=/admin/users'
    )
    expect(
      maskPersonalPaths(
        `/login?from=${encodeURIComponent('https://communo.app/admin?q=dupont#x')}`
      )
    ).toBe('/login?from=https%3A%2F%2Fcommuno.app%2Fadmin')
    // Not an admin URL: left as it is.
    expect(maskPersonalPaths('/login?from=%2Fpooling%3Fq%3Dperceuse')).toBe(
      '/login?from=%2Fpooling%3Fq%3Dperceuse'
    )
    expect(
      maskPersonalPaths('/login?from=%2Fadministration%3Fq%3Ddupont')
    ).toBe('/login?from=%2Fadministration%3Fq%3Ddupont')
  })

  it('are cleaned in every URL property of a PostHog event', () => {
    const result = sanitizePostHogEvent({
      uuid: 'e-10',
      event: '$pageview',
      properties: {
        distinct_id: UUID,
        $current_url: `https://communo.app/admin/users?${LIST_STATE}`,
        $pathname: '/admin/users',
        $referrer: `https://communo.app/admin/users?${LIST_STATE}`,
        $prev_pageview_pathname: '/admin/bookings',
        $session_entry_url: `https://communo.app/admin/bookings?${LIST_STATE}#x`,
        links: [`/admin/materials?${LIST_STATE}`, '/pooling?q=perceuse'],
        $elements: [
          { tag_name: 'a', attr__href: `/admin/users?${LIST_STATE}` },
        ],
        $set_once: {
          $initial_current_url: `https://communo.app/admin/users?${LIST_STATE}`,
          $initial_pathname: '/admin/users',
        },
      },
      $set_once: {
        $initial_current_url: `https://communo.app/admin/users?${LIST_STATE}`,
      },
    })

    expect(result?.properties).toEqual({
      distinct_id: UUID,
      $current_url: 'https://communo.app/admin/users',
      $pathname: '/admin/users',
      $referrer: 'https://communo.app/admin/users',
      $prev_pageview_pathname: '/admin/bookings',
      $session_entry_url: 'https://communo.app/admin/bookings',
      links: ['/admin/materials', '/pooling?q=perceuse'],
      $elements: [{ tag_name: 'a', attr__href: '/admin/users' }],
      $set_once: {
        $initial_current_url: 'https://communo.app/admin/users',
        $initial_pathname: '/admin/users',
      },
    })
    expect(result?.$set_once).toEqual({
      $initial_current_url: 'https://communo.app/admin/users',
    })
    expect(typed(result)).toEqual([])
  })

  it('are cleaned in the autocapture elements chain, which is not itself a URL', () => {
    const result = sanitizePostHogEvent({
      uuid: 'e-12',
      event: '$autocapture',
      properties: {
        $current_url: 'https://communo.app/admin/users?q=dupont',
        $elements_chain:
          'a.chakra-link:href="/admin/users?q=dupont&page=2"nth-child="1";' +
          'a:href="/admin/users/jean-dupont"nth-child="2";' +
          'a:href="/pooling?q=perceuse"nth-child="3"',
      },
    })

    expect(result?.properties).toEqual({
      $current_url: 'https://communo.app/admin/users',
      $elements_chain:
        'a.chakra-link:href="/admin/users"nth-child="1";' +
        'a:href="/admin/users/:slug"nth-child="2";' +
        'a:href="/pooling?q=perceuse"nth-child="3"',
    })
  })

  it('are cleaned when they are the key of a property, as in a heatmap', () => {
    const result = sanitizePostHogEvent({
      uuid: 'e-11',
      event: '$$heatmap',
      properties: {
        $heatmap_data: {
          'https://communo.app/admin/users?q=dupont': [{ x: 1, y: 2 }],
          'https://communo.app/admin/users?q=martin&page=2': [{ x: 3, y: 4 }],
          'https://communo.app/user/camille-martin': [{ x: 5, y: 6 }],
          'https://communo.app/pooling?q=perceuse': [{ x: 7, y: 8 }],
        },
      },
    })

    expect(result?.properties.$heatmap_data).toEqual({
      // Two lists of points for what is now one URL: both are kept.
      'https://communo.app/admin/users': [
        { x: 1, y: 2 },
        { x: 3, y: 4 },
      ],
      'https://communo.app/user/:slug': [{ x: 5, y: 6 }],
      'https://communo.app/pooling?q=perceuse': [{ x: 7, y: 8 }],
    })
  })

  it('are cleaned in error reports, quoted in a message included', () => {
    const result = sanitizePostHogEvent({
      uuid: 'e-12',
      event: '$exception',
      properties: {
        distinct_id: UUID,
        $current_url: `https://communo.app/admin/users?${LIST_STATE}`,
        $exception_list: [
          {
            type: 'Error',
            value: `Failed to fetch RSC payload for https://communo.app/admin/users?${LIST_STATE}. Falling back to browser navigation.`,
          },
          { type: 'Error', value: `Cannot open "/admin/users?q=dupont" (500)` },
        ],
      },
    })

    expect(result?.properties.$current_url).toBe(
      'https://communo.app/admin/users'
    )
    expect(result?.properties.$exception_list).toEqual([
      {
        type: 'Error',
        value:
          'Failed to fetch RSC payload for https://communo.app/admin/users Falling back to browser navigation.',
      },
      { type: 'Error', value: 'Cannot open "/admin/users" (500)' },
    ])
    expect(typed(result)).toEqual([])

    expect(
      scrubExceptionProperties({
        $current_url: `https://communo.app/admin/users?${LIST_STATE}`,
      })
    ).toEqual({ $current_url: 'https://communo.app/admin/users' })
  })

  it('are cleaned in Sentry events', () => {
    const event = scrubSentryEvent({
      request: { url: `https://communo.app/admin/users?${LIST_STATE}` },
      breadcrumbs: [
        {
          message: `navigate to /admin/users?${LIST_STATE}`,
          data: {
            from: `/admin/users?${LIST_STATE}`,
            to: '/admin/bookings?q=dupont#x',
          },
        },
      ],
    })

    expect(event.request?.url).toBe('https://communo.app/admin/users')
    expect(event.breadcrumbs?.[0]).toEqual({
      message: 'navigate to /admin/users',
      data: { from: '/admin/users', to: '/admin/bookings' },
    })
    expect(typed(event)).toEqual([])
  })
})
