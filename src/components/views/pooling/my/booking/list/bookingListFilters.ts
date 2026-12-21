import type { MyBookingsSuggestionsQuery } from '@/graphql/api/generated'

import type { BookingListViewFilters } from './bookingListViews'

export const BOOKING_LIST_PERIODS = [
  'any',
  'today',
  'week',
  'month',
  'past',
] as const

export type BookingListPeriod = (typeof BOOKING_LIST_PERIODS)[number]

export function isBookingListPeriod(
  value: unknown
): value is BookingListPeriod {
  return (BOOKING_LIST_PERIODS as readonly unknown[]).includes(value)
}

/** A filter picked from a suggestion, shown as a removable chip. */
export type BookingListPick = {
  kind: 'material' | 'person' | 'circle'
  slug: string
  label: string
}

const formatLocalDate = (date: Date): string => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const shiftLocalDate = (base: Date, days: number): Date => {
  const next = new Date(base)
  next.setHours(0, 0, 0, 0)
  next.setDate(next.getDate() + days)
  return next
}

/**
 * The bookings (or active occurrences) that overlap a period, sent to the backend's
 * occurrence-aware BookingPeriodFilter (`periodStart` / `periodEnd`).
 */
export function periodBounds(
  period: BookingListPeriod,
  now: Date = new Date()
): {
  periodStart?: string
  periodEnd?: string
} {
  const today = shiftLocalDate(now, 0)
  switch (period) {
    case 'today':
      return {
        periodStart: formatLocalDate(today),
        periodEnd: formatLocalDate(today),
      }
    case 'week':
      return {
        periodStart: formatLocalDate(today),
        periodEnd: formatLocalDate(shiftLocalDate(today, 6)),
      }
    case 'month':
      return {
        periodStart: formatLocalDate(today),
        periodEnd: formatLocalDate(shiftLocalDate(today, 29)),
      }
    case 'past':
      return {
        periodStart: '1970-01-01',
        periodEnd: formatLocalDate(shiftLocalDate(today, -1)),
      }
    case 'any':
    default:
      return {}
  }
}

/** The view's filters narrowed to a period. */
export function withPeriod(
  filters: BookingListViewFilters,
  period: BookingListPeriod,
  now: Date = new Date()
): BookingListViewFilters {
  const bounds = periodBounds(period, now)
  return {
    ...filters,
    ...(bounds.periodStart ? { periodStart: bounds.periodStart } : {}),
    ...(bounds.periodEnd ? { periodEnd: bounds.periodEnd } : {}),
  }
}

/** What a suggested pick shows beside its name. */
export type BookingSuggestionDetail = {
  /** Picture of the material, avatar of the person or logo of the community. */
  image?: string
  /** For a person: the community they borrow for, when every match is for the same one. */
  sub?: string
  /** How many of the matching bookings involve it. */
  count: number
}

export const suggestionKey = (pick: Pick<BookingListPick, 'kind' | 'slug'>) =>
  `${pick.kind}-${pick.slug}`

export type BookingSuggestions = {
  materials: BookingListPick[]
  people: BookingListPick[]
  circles: BookingListPick[]
  /** By suggestionKey(): what each pick above shows beside its name. */
  details: Record<string, BookingSuggestionDetail>
  bookings: {
    id: string
    label: string
    startDate: string
    endDate: string
    status: string
  }[]
}

/** The matching bookings, as the materials, people and communities they involve, and themselves. */
export function groupSuggestions(
  data: MyBookingsSuggestionsQuery | undefined,
  side: 'owner' | 'applicant',
  max = 4
): BookingSuggestions {
  const materials = new Map<string, BookingListPick>()
  const people = new Map<string, BookingListPick>()
  const circles = new Map<string, BookingListPick>()
  const bookings: BookingSuggestions['bookings'] = []
  const details: BookingSuggestions['details'] = {}
  const seen = (pick: BookingListPick, image?: string | null, sub?: string) => {
    const key = suggestionKey(pick)
    const detail = details[key]
    if (!detail) {
      details[key] = { image: image ?? undefined, sub, count: 1 }
      return
    }
    detail.count += 1
    // A person borrowing for several communities, or on their own too: no single one to name.
    if (detail.sub !== sub) detail.sub = undefined
  }

  for (const edge of data?.materialBookings?.edges ?? []) {
    const node = edge?.node
    if (!node) continue
    if (node.material?.slug && node.material.name) {
      const pick: BookingListPick = {
        kind: 'material',
        slug: node.material.slug,
        label: node.material.name,
      }
      materials.set(pick.slug, pick)
      seen(pick, node.material.images?.edges?.[0]?.node?.contentUrl)
    }
    // A borrower's own name is no use to them: people are suggested to lenders only.
    if (side === 'owner' && node.user?.slug) {
      const pick: BookingListPick = {
        kind: 'person',
        slug: node.user.slug,
        label: node.user.fullname,
      }
      people.set(pick.slug, pick)
      seen(pick, node.user.avatar?.contentUrl, node.circle?.name)
    }
    if (node.circle?.slug) {
      const pick: BookingListPick = {
        kind: 'circle',
        slug: node.circle.slug,
        label: node.circle.name,
      }
      circles.set(pick.slug, pick)
      seen(pick, node.circle.logo?.contentUrl)
    }
    bookings.push({
      id: node.id,
      label: [node.material?.name, node.circle?.name ?? node.user?.fullname]
        .filter(Boolean)
        .join(' · '),
      startDate: node.startDate,
      endDate: node.endDate,
      status: node.status,
    })
  }

  return {
    materials: [...materials.values()].slice(0, max),
    people: [...people.values()].slice(0, max),
    circles: [...circles.values()].slice(0, max),
    details,
    bookings: bookings.slice(0, max),
  }
}

const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/**
 * A label cut where the searched words match, whatever the case and the accents, so that the
 * match can be shown in the suggestion. Folding keeps the length: positions map back as they are.
 */
export function highlightParts(
  label: string,
  words: string
): { text: string; hit: boolean }[] {
  const needles = fold(words).split(/\s+/).filter(Boolean)
  const folded = fold(label)
  if (needles.length === 0 || folded.length !== label.length) {
    return [{ text: label, hit: false }]
  }
  const hit = new Array<boolean>(label.length).fill(false)
  for (const needle of needles) {
    for (
      let at = folded.indexOf(needle);
      at !== -1;
      at = folded.indexOf(needle, at + needle.length)
    ) {
      hit.fill(true, at, at + needle.length)
    }
  }
  const parts: { text: string; hit: boolean }[] = []
  for (let i = 0; i < label.length; i += 1) {
    const last = parts[parts.length - 1]
    if (last && last.hit === hit[i]) {
      last.text += label[i]
    } else {
      parts.push({ text: label[i], hit: hit[i] })
    }
  }
  return parts
}
