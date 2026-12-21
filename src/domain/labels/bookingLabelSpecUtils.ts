import { extractIdFromIri } from '@/utils/extractIdFromIri'

import type { LabelSpec } from './labelTypes'
import { bookingLabelFileName, bookingLabelUrl } from './labelUrlsUtils'

export type LabelBooking = {
  id: string
  slug?: string | null
  startDate?: string | null
  endDate?: string | null
  material?: { name?: string | null } | null
}

const formatDateRange = (
  locale: string,
  startDate?: string | null,
  endDate?: string | null
): string => {
  if (!startDate || !endDate) return ''
  const start = new Date(startDate)
  const end = new Date(endDate)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return ''
  const formatter = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' })
  try {
    return formatter.formatRange(start, end)
  } catch {
    return `${formatter.format(start)} – ${formatter.format(end)}`
  }
}

type TranslateFn = (key: string, options?: Record<string, unknown>) => string

/** Builds the printable label spec for a booking. */
export const buildBookingLabelSpec = (
  booking: LabelBooking,
  counterpartName: string,
  locale: string,
  t: TranslateFn
): LabelSpec => {
  const dates = formatDateRange(locale, booking.startDate, booking.endDate)
  const reference = booking.slug || extractIdFromIri(booking.id).slice(0, 8)
  return {
    title: booking.material?.name || t('pooling.labels.bookingFallbackTitle'),
    subtitle: t('pooling.labels.booking.with', {
      name: counterpartName,
      dates,
    }),
    monoRef: `#${reference}`,
    url: bookingLabelUrl(booking.id),
    caption: t('pooling.labels.caption.booking'),
    fileName: bookingLabelFileName(reference),
  }
}
