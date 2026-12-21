import {
  createLoader,
  createParser,
  createSerializer,
  parseAsString,
} from 'nuqs'

import {
  type AdministeredCircle,
  circleIri,
} from '@/components/views/pooling/Search/v2/context/forWho'
import { FOR_ME } from '@/components/views/pooling/Search/v2/searchParams'
import type { InitialBookingSelection } from '@/stores/booking/initialSelection'

/**
 * The booking a link asks the material page to prepare (COM-274):
 * `/pooling/<slug>?book=1&start=2026-06-14&end=2026-06-15&qty=40&for=lvc`.
 *
 * - `book=1` opens the period step right away;
 * - `start` / `end` / `qty` pre-fill the calendar and the quantity, whenever the booking opens;
 * - `for` is who books: `me`, or the slug of a circle I administer.
 *
 * Every key is optional and a malformed value is dropped, so a stale or hand-edited link
 * never breaks the page; without any of them the page behaves exactly as before.
 */

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

/** `YYYY-MM-DD`, kept as a string: a `Date` would drift with the browser time zone. */
const parseAsIsoDay = createParser<string>({
  parse: (value) =>
    ISO_DAY.test(value) && !Number.isNaN(Date.parse(value)) ? value : null,
  serialize: (value) => value,
})

const parseAsQuantity = createParser<number>({
  parse: (value) => {
    if (!/^\d+$/.test(value)) {
      return null
    }
    const parsed = Number.parseInt(value, 10)

    return parsed >= 1 ? parsed : null
  },
  serialize: (value) => String(value),
})

/** `book=1`; any other value reads as absent. */
const parseAsBookFlag = createParser<boolean>({
  parse: (value) => (value === '1' ? true : null),
  serialize: (value) => (value ? '1' : '0'),
})

export const bookingDeepLinkParsers = {
  book: parseAsBookFlag.withDefault(false),
  start: parseAsIsoDay,
  end: parseAsIsoDay,
  qty: parseAsQuantity,
  for: parseAsString,
}

/**
 * Build a material page link, e.g.
 * `serializeBookingDeepLink('/pooling/barnum', { book: true, qty: 2 })` →
 * `/pooling/barnum?book=1&qty=2`. Null values and `book: false` are left out.
 */
export const serializeBookingDeepLink = createSerializer(bookingDeepLinkParsers)

/** Parse a deep link outside React (tests). */
export const loadBookingDeepLink = createLoader(bookingDeepLinkParsers)

export type BookingDeepLinkParams = {
  start: string | null
  end: string | null
  qty: number | null
}

export type DeepLinkSelection = Pick<
  InitialBookingSelection,
  'startDate' | 'endDate' | 'quantity'
>

/**
 * The selection the booking flow opens on, or null when the link carries none (the flow then
 * starts empty, as before). An end before the start, or without a start, is dropped: the
 * first day alone is still a valid pick.
 */
export const deepLinkSelection = ({
  start,
  end,
  qty,
}: BookingDeepLinkParams): DeepLinkSelection | null => {
  if (!start && qty === null) {
    return null
  }

  return {
    startDate: start,
    endDate: start ? (end && end >= start ? end : start) : null,
    quantity: qty,
  }
}

export type BookingForTarget =
  /** Book for myself. */
  | { kind: 'me'; iri: string }
  /** Book for a circle I administer. */
  | { kind: 'circle'; iri: string; slug: string; name: string }
  /** The link names a circle I do not administer: book for myself instead, and say so. */
  | { kind: 'rejected'; iri: string; slug: string }

/**
 * Who the booking is for, from the link's `for`. The rule is the search's (`resolveForWho`):
 * only a circle I administer may be booked for. Null without `for` (or signed out): the page
 * keeps its current context.
 */
export const resolveBookingFor = (
  forParam: string | null,
  administered: ReadonlyArray<AdministeredCircle>,
  userIri: string | null | undefined
): BookingForTarget | null => {
  if (!forParam || !userIri) {
    return null
  }
  if (forParam === FOR_ME) {
    return { kind: 'me', iri: userIri }
  }
  const circle = administered.find((item) => item.slug === forParam)

  return circle
    ? {
        kind: 'circle',
        iri: circleIri(circle.slug),
        slug: circle.slug,
        name: circle.name,
      }
    : { kind: 'rejected', iri: userIri, slug: forParam }
}

/** Whether the global context already books as `target` would. */
export const isTargetContext = (
  target: BookingForTarget,
  global: { contextIri: string | null; isUser: boolean }
): boolean =>
  target.kind === 'circle' ? global.contextIri === target.iri : global.isUser
