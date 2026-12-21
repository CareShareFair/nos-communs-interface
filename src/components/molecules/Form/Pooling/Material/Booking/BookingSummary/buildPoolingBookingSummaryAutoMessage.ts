import type { TFunction } from 'i18next'

import { bookingVariantLines } from '@/components/views/pooling/show/variants/materialVariantsUtils'
import type { BookingSummary__MaterialBookingFragment } from '@/graphql/api/generated'
import { formatTimeLabel } from '@/utils/date'
import { formatRecurrenceRule } from '@/utils/formatRecurrenceRule'
import {
  materialOptionDisplayTitle,
  type MaterialOptionPolymorphicNode,
} from '@/utils/materialOptionDisplay'

import type { RecurrenceConfig } from '../AvailabilityPlanning/RecurrenceFields'

/** Local calendar date (avoids UTC shift on midnight-only ISO strings). */
function parseLocalYmd(iso: string | null | undefined): Date | null {
  if (!iso) return null
  const datePart = iso.split('T')[0]
  const [y, m, d] = datePart.split('-').map(Number)
  if (!y || !m || !d) {
    return null
  }
  return new Date(y, m - 1, d)
}

function sameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

/** Format long selon la locale i18next (ex. `fr` → « 28 avril 2026 »). */
function formatLongDate(iso: string, locale: string): string {
  const parsed = parseLocalYmd(iso)
  if (!parsed) {
    return iso
  }
  const tag = locale?.trim() || 'en'
  try {
    return new Intl.DateTimeFormat(tag, { dateStyle: 'long' }).format(parsed)
  } catch {
    return new Intl.DateTimeFormat('en', { dateStyle: 'long' }).format(parsed)
  }
}

/**
 * Formats a slot date range using i18next:
 * - Same day: long date
 * - Same month/year: slotRangeSameMonth key ("du X au Y mois année")
 * - Different months: slotRangeCrossMonth key ("du X mois1 au Y mois2")
 */
function formatSlotRange(
  startIso: string,
  endIso: string,
  locale: string,
  t: TFunction
): string {
  const s = parseLocalYmd(startIso)
  const e = parseLocalYmd(endIso)
  if (!s || !e || sameLocalDay(s, e)) {
    return formatLongDate(startIso, locale)
  }
  const tag = locale?.trim() || 'en'
  if (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth()) {
    try {
      const dayFmt = new Intl.DateTimeFormat(tag, { day: 'numeric' })
      const monthYearFmt = new Intl.DateTimeFormat(tag, {
        month: 'long',
        year: 'numeric',
      })
      return t('pooling.show.booking.summary.message.slotRangeSameMonth', {
        startDay: dayFmt.format(s),
        endDay: dayFmt.format(e),
        monthYear: monthYearFmt.format(e),
      })
    } catch {
      // fall through to full date range
    }
  }
  return t('pooling.show.booking.summary.message.slotRangeCrossMonth', {
    startDate: formatLongDate(startIso, locale),
    endDate: formatLongDate(endIso, locale),
  })
}

export function buildPoolingBookingSummaryAutoMessage(params: {
  booking: BookingSummary__MaterialBookingFragment
  mainOwnerName: string
  me?: string | null
  isCircleContext: boolean
  circleContextName?: string | null
  t: TFunction
  language: string
  isRecurring?: boolean
  recurrenceConfig?: RecurrenceConfig
  recurringSlots?: Array<{
    startDate: string
    endDate: string
    available: boolean
    skipped?: boolean
    overrideStartTime?: string | null
    overrideEndTime?: string | null
    overrideQuantity?: number | null
  }>
  startTime?: string | null
  endTime?: string | null
}): string {
  const {
    booking,
    mainOwnerName,
    me,
    isCircleContext,
    circleContextName,
    t,
    language,
    isRecurring,
    recurrenceConfig,
    recurringSlots,
    startTime,
    endTime,
  } = params

  const start = booking?.startDate
  const end = booking?.endDate

  if (!start || !end) {
    return ''
  }

  const s = parseLocalYmd(start)
  const e = parseLocalYmd(end)
  const startFmt = formatLongDate(start, language)
  const endFmt = formatLongDate(end, language)

  const timeRangeLabel =
    startTime && endTime
      ? t('pooling.show.booking.summary.message.timeRange', {
          startTime: formatTimeLabel(startTime),
          endTime: formatTimeLabel(endTime),
        })
      : ''

  const dateRange =
    s && e && sameLocalDay(s, e)
      ? t('pooling.show.booking.summary.periodItem.singleDay.label', {
          day: startFmt,
        }) + timeRangeLabel
      : t('pooling.show.booking.summary.periodItem.range.label', {
          startDate: startFmt,
          endDate: endFmt,
        }) + timeRangeLabel

  const rq = Math.max(1, booking.requestedQuantity ?? 1)
  // With variants (COM-247), the lines say what is asked, one bullet each, in line order.
  const materialName = booking.material?.name?.trim() ?? ''
  const variantsList = bookingVariantLines(booking.variantLines)
    .filter((line) => line.quantity > 0)
    .map(
      (line) =>
        '\n' +
        t('pooling.show.booking.summary.message.variantBullet', {
          count: line.quantity,
          name: materialName,
          label: line.labels.join(' · '),
        })
          .replace(/ {2,}/g, ' ')
          .trim()
    )
    .join('')
  const quantityParagraph =
    rq > 1
      ? '\n\n' +
        t('pooling.show.booking.summary.message.quantityParagraph', {
          count: rq,
        })
      : ''

  const lines: string[] = []
  for (const edge of booking.bookingOptions?.edges ?? []) {
    const node = edge?.node
    if (!node || (node.quantity ?? 0) < 1) {
      continue
    }
    const mo = node.materialOption
    if (!mo) {
      continue
    }
    const title = materialOptionDisplayTitle(
      mo as MaterialOptionPolymorphicNode
    )
    const qty = node.quantity ?? 1
    lines.push(
      qty > 1
        ? t('pooling.show.booking.summary.message.optionBulletWithQty', {
            label: title,
            count: qty,
          })
        : t('pooling.show.booking.summary.message.optionBullet', {
            label: title,
          })
    )
  }

  const optionsParagraph =
    lines.length > 0
      ? '\n\n' +
        t('pooling.show.booking.summary.message.optionsIntro') +
        '\n' +
        lines.join('\n')
      : ''

  // Greeting: " Michel" (with leading space) for individual owners, "" for circle owners
  const ownerGreeting = mainOwnerName?.trim() ? ` ${mainOwnerName.trim()}` : ''

  const requesterName = me?.trim() || ''
  const circleContextLabel = circleContextName?.trim() || ''
  const signature =
    isCircleContext && circleContextLabel
      ? `${requesterName}\n${t(
          'pooling.show.booking.summary.message.onBehalfOfCircle',
          {
            circleName: circleContextLabel,
          }
        )}`
      : requesterName

  /** The variants template when lines were picked, else the period one. */
  const message = (range: string) =>
    variantsList
      ? t('pooling.show.booking.summary.message.defaultMessageVariants', {
          ownerGreeting,
          me: signature,
          variantsList,
          dateRange: range,
          optionsParagraph,
        })
      : t('pooling.show.booking.summary.message.defaultMessage', {
          ownerGreeting,
          me: signature,
          dateRange: range,
          quantityParagraph,
          optionsParagraph,
        })

  if (isRecurring && recurrenceConfig) {
    const startIso = booking.startDate
    const [sy, sm, sd] = startIso.split('T')[0].split('-').map(Number)
    const startDateObj = new Date(sy, sm - 1, sd)

    // Determine recurrence end date
    let lastDateObj = startDateObj
    if (recurrenceConfig.endMode === 'until' && recurrenceConfig.until) {
      const [uy, um, ud] = recurrenceConfig.until.split('-').map(Number)
      lastDateObj = new Date(uy, um - 1, ud)
    } else if (recurrenceConfig.endMode === 'count') {
      const count = recurrenceConfig.occurrenceCount
      const val = recurrenceConfig.intervalValue
      const unit = recurrenceConfig.intervalUnit
      const last = new Date(startDateObj)
      if (unit === 'week') {
        last.setDate(last.getDate() + (count - 1) * val * 7)
      } else if (unit === 'month') {
        last.setMonth(last.getMonth() + (count - 1) * val)
      }
      lastDateObj = last
    }

    const lastDateIso = `${lastDateObj.getFullYear()}-${String(lastDateObj.getMonth() + 1).padStart(2, '0')}-${String(lastDateObj.getDate()).padStart(2, '0')}`
    const lastDateFmt = formatLongDate(lastDateIso, language)

    const frequencyLabel =
      formatRecurrenceRule(
        {
          intervalUnit: recurrenceConfig.intervalUnit,
          intervalValue: recurrenceConfig.intervalValue,
          weekdays: recurrenceConfig.weekdays,
          monthlyMode: recurrenceConfig.monthlyMode,
        },
        booking.startDate,
        language,
        t
      ) ?? ''

    const rangeLabel = formatSlotRange(
      booking.startDate,
      lastDateIso + 'T00:00:00Z',
      language,
      t
    )

    const recurrenceRange =
      t('pooling.show.booking.summary.message.recurrenceRange', {
        frequency: frequencyLabel,
        range: rangeLabel,
      }) + timeRangeLabel

    let slotsList = ''
    const globalRequestedQty = Math.max(1, booking.requestedQuantity ?? 1)
    const visibleSlots = (recurringSlots ?? []).filter(
      (s) => !s.skipped && (s.available || s.overrideStartTime != null)
    )
    if (visibleSlots.length > 0) {
      slotsList =
        '\n' +
        visibleSlots
          .map((slot) => {
            const rangeFmt = formatSlotRange(
              slot.startDate,
              slot.endDate,
              language,
              t
            )

            let suffix = ''

            if (
              slot.overrideStartTime &&
              slot.overrideEndTime &&
              (slot.overrideStartTime !== startTime ||
                slot.overrideEndTime !== endTime)
            ) {
              suffix += t('pooling.show.booking.summary.message.timeRange', {
                startTime: formatTimeLabel(slot.overrideStartTime),
                endTime: formatTimeLabel(slot.overrideEndTime),
              })
            }

            if (
              slot.overrideQuantity != null &&
              slot.overrideQuantity < globalRequestedQty
            ) {
              suffix += ` ${t(
                'pooling.show.booking.summary.message.slotQuantityNote',
                { count: slot.overrideQuantity }
              )}`
            }

            return `- ${rangeFmt}${suffix}`
          })
          .join('\n')
    }

    return message(`${recurrenceRange}${slotsList}`)
  }

  return message(dateRange)
}
