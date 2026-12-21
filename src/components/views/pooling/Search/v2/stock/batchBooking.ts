import {
  type VariantLineDraft,
  variantLinesToInput,
  variantLinesTotal,
} from '@/components/views/pooling/show/variants/materialVariantsUtils'
import { isInsuranceCertificateValid } from '@/utils/insuranceCertificate'

import { materialLink } from '../materialLink'
import type { StockOwner } from './stockOwners'

/**
 * "Book the N at once" (US-28, COM-281), pure: the lines sent to `createBookingBatch`, its
 * per-line report read back against them, and what the report adds up to. Tested on its own.
 */

export type BatchBookingLine = {
  materialId: string
  slug: string
  /** Shown in the confirmation and the report. */
  name: string
  lenderLabel: string | null
  /** Units the combination takes from this material. */
  quantity: number
  /** The material's main picture; null: the placeholder. */
  cover: string | null
  /** Who lends it, as a picture (the hits of the page, else initials). */
  owner: StockOwner
  /**
   * The combinations chosen for a material with variants (COM-281), as the material page's
   * composer keeps them; empty for a material without variants, or one not chosen yet.
   */
  variantLines: VariantLineDraft[]
}

/** The units a line asks for: its composition when one was chosen, else the combination's. */
export const lineQuantity = (line: BatchBookingLine): number =>
  variantLinesTotal(line.variantLines) || line.quantity

export type BatchBookingRequest = {
  lines: BatchBookingLine[]
  /** First and last day of the period, `Y-m-d`: the period the availability was computed on. */
  from: string
  to: string
}

/** Error codes of a failed line, as the API names them. */
export const BATCH_ERROR_CODES = [
  'duplicate_material',
  'already_requested',
  'material_not_found',
  'invalid_line',
  'insurance_required',
  'validation_failed',
  'unprocessable',
  'access_denied',
  'error',
] as const

export type BatchErrorCode = (typeof BATCH_ERROR_CODES)[number]

/** A line of the report, joined to the line it answers. */
export type BatchReportRow = {
  line: BatchBookingLine
  status: 'sent' | 'failed'
  /** `/material_bookings/{id}` of a sent request. */
  bookingId: string | null
  errorCode: BatchErrorCode | null
  /** The API's message, translated by it; only shown for `validation_failed`. */
  errorMessage: string | null
}

export type BatchOutcome = 'sent' | 'partial' | 'failed'

/** The most lines the API takes in one batch. */
export const MAX_BATCH_LINES = 10

/** `linesJson` of the mutation: each material, its units, and its variant lines when chosen. */
export const batchLinesJson = (lines: BatchBookingLine[]): string =>
  JSON.stringify(
    lines.map((line) => {
      const variantLines = variantLinesToInput(line.variantLines)

      return {
        materialId: line.materialId,
        quantity: lineQuantity(line),
        ...(variantLines ? { variantLines } : {}),
      }
    })
  )

/** The request with the composition chosen for one of its lines. */
export const withVariantLines = (
  request: BatchBookingRequest,
  materialId: string,
  variantLines: VariantLineDraft[]
): BatchBookingRequest => ({
  ...request,
  lines: request.lines.map((line) =>
    line.materialId === materialId ? { ...line, variantLines } : line
  ),
})

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)

const stringOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value !== '' ? value : null

const toErrorCode = (value: unknown): BatchErrorCode =>
  BATCH_ERROR_CODES.includes(value as BatchErrorCode)
    ? (value as BatchErrorCode)
    : 'error'

/**
 * `reportJson` read against the lines sent: the API answers one entry per line, in the order
 * given. A line the report does not answer (an unreadable report, a short one) is counted as
 * failed with `error`: the person is told to book it by hand rather than left to believe it went.
 */
export const parseBatchReport = (
  json: string | null | undefined,
  lines: BatchBookingLine[]
): BatchReportRow[] => {
  let entries: unknown[] = []
  try {
    const data: unknown = json ? JSON.parse(json) : []
    entries = Array.isArray(data) ? data : []
  } catch {
    entries = []
  }

  return lines.map((line, index) => {
    const entry = entries[index]
    if (isRecord(entry) && entry.status === 'sent') {
      return {
        line,
        status: 'sent',
        bookingId: stringOrNull(entry.bookingId),
        errorCode: null,
        errorMessage: null,
      }
    }
    const record = isRecord(entry) ? entry : {}

    return {
      line,
      status: 'failed',
      bookingId: null,
      errorCode: toErrorCode(record.errorCode),
      errorMessage: stringOrNull(record.errorMessage),
    }
  })
}

export const countSent = (rows: BatchReportRow[]): number =>
  rows.filter((row) => row.status === 'sent').length

export const batchOutcome = (rows: BatchReportRow[]): BatchOutcome => {
  const sent = countSent(rows)
  if (sent === rows.length && sent > 0) {
    return 'sent'
  }

  return sent === 0 ? 'failed' : 'partial'
}

/** The uuid of `/material_bookings/{uuid}`, for the page of a sent request. */
export const bookingUuid = (bookingId: string | null): string | null =>
  bookingId?.match(/\/material_bookings\/([^/?#]+)$/)?.[1] ?? null

/** "Book manually": the material page, period step open, dates and the line's quantity. */
export const manualBookingLink = (
  line: BatchBookingLine,
  { from, to }: Pick<BatchBookingRequest, 'from' | 'to'>
): string =>
  materialLink(
    line.slug,
    { from, to: to === from ? null : to, qty: null },
    { book: true, quantity: line.quantity }
  )

type InsuranceDoc = Parameters<typeof isInsuranceCertificateValid>[0]

/**
 * The insurance guard of the batch, as the material page's `runBorrowFlowOrShowInsuranceDialog`:
 * the names of the materials that ask for a valid certificate the borrower (the context) does
 * not have. Empty: the batch may go.
 */
export const insuranceBlockers = (
  materials: Array<{ name: string; requireValidInsurance: boolean }>,
  borrowerDoc: InsuranceDoc
): string[] =>
  isInsuranceCertificateValid(borrowerDoc)
    ? []
    : materials
        .filter((material) => material.requireValidInsurance)
        .map((material) => material.name)

type Translate = (key: string, options?: Record<string, unknown>) => string

export const BATCH_KEY = 'pooling.search.v2.stock.batch'

const utcDay = (day: string): number => {
  const [year, month, date] = day.split('-').map(Number)

  return Date.UTC(year, (month ?? 1) - 1, date ?? 1)
}

/** "14 juin" of a `Y-m-d` day, in the locale, whatever the time zone. */
const formatDay = (day: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(utcDay(day))

/** "Le 14 juin (1 jour)", "Du 14 au 15 juin (2 jours)": the period every request is made on. */
export const batchPeriod = (
  { from, to }: Pick<BatchBookingRequest, 'from' | 'to'>,
  { t, locale }: { t: Translate; locale: string }
): string => {
  const days = Math.max(
    1,
    Math.round((utcDay(to) - utcDay(from)) / 86_400_000) + 1
  )
  const span = t(`${BATCH_KEY}.period.days`, { count: days })

  return from === to
    ? t(`${BATCH_KEY}.period.single`, { day: formatDay(from, locale), span })
    : t(`${BATCH_KEY}.period.range`, {
        from: formatDay(from, locale),
        to: formatDay(to, locale),
        span,
      })
}

/** "18 nov.", "18 → 21 nov.", "28 nov. → 2 déc.": the period, short, for the summary line. */
export const batchPeriodShort = (
  { from, to }: Pick<BatchBookingRequest, 'from' | 'to'>,
  locale: string
): string => {
  const dayMonth = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
  const dayOnly = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    timeZone: 'UTC',
  })
  if (from === to) {
    return dayMonth.format(utcDay(from))
  }
  const sameMonth = from.slice(0, 7) === to.slice(0, 7)
  const start = sameMonth
    ? dayOnly.format(utcDay(from))
    : dayMonth.format(utcDay(from))

  return `${start} → ${dayMonth.format(utcDay(to))}`
}

/** "18 → 21 nov. · 7 unités · 6 demandes": the one line that sums the batch up. */
export const batchSummary = (
  request: BatchBookingRequest,
  {
    t,
    locale,
    unit,
  }: { t: Translate; locale: string; unit: (count: number) => string }
): string => {
  const units = request.lines.reduce((sum, line) => sum + lineQuantity(line), 0)

  return [
    batchPeriodShort(request, locale),
    `${units} ${unit(units)}`,
    t(`${BATCH_KEY}.confirm.requests`, { count: request.lines.length }),
  ].join(' · ')
}

/** "24 × Chaise pliante bois · Ville de Villeurbanne" */
export const batchLineLabel = (line: BatchBookingLine): string =>
  [`${lineQuantity(line)} × ${line.name}`, line.lenderLabel]
    .filter(Boolean)
    .join(' · ')

/** Why a line failed, in the person's words: the API's message for a broken rule. */
export const batchFailureReason = (
  row: BatchReportRow,
  t: Translate
): string =>
  row.errorCode === 'validation_failed' && row.errorMessage
    ? row.errorMessage
    : t(`${BATCH_KEY}.report.reason.${row.errorCode ?? 'error'}`)
