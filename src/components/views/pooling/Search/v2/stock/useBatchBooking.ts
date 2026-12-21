import { useMutation } from '@apollo/client/react'
import { useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import type { VariantLineDraft } from '@/components/views/pooling/show/variants/materialVariantsUtils'
import type { BookingTable__MaterialBookingFragment } from '@/graphql/api/generated'
import { SearchCreateBookingBatchDocument } from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'
import { useContextualPath } from '@/hooks/useContextualPath'
import { getInsuranceUploadPath } from '@/utils/activeBorrowerInsurance'

import { useSearchTracking } from '../tracking'
import {
  type BatchBookingRequest,
  batchLinesJson,
  batchOutcome,
  type BatchReportRow,
  countSent,
  parseBatchReport,
  withVariantLines,
} from './batchBooking'
import { batchBookingCards, borrowerOf } from './batchBookingCards'
import type { BatchLineDetailsOf } from './batchLineDetails'
import { showBatchSuccessToast } from './showBatchSuccessToast'
import { useInsuranceBlockers } from './useInsuranceBlockers'

export type { BatchBookingLine, BatchBookingRequest } from './batchBooking'

/**
 * - `ready`: `book` opens the confirmation;
 * - `needsDates`: no period searched, nothing to book yet;
 * - `networkContext`: a network cannot borrow; the API refuses a batch made in its name.
 */
export type BatchBookingAvailability = 'ready' | 'needsDates' | 'networkContext'

/** Where the combination dialog stands: its lines, then the confirmation, then the failures. */
export type BatchStep =
  | { kind: 'combination' }
  | { kind: 'confirm'; request: BatchBookingRequest }
  | {
      kind: 'insurance'
      request: BatchBookingRequest
      /** Names of the materials asking for a certificate the borrower lacks. */
      blockers: string[]
      uploadPath: string
    }
  | {
      kind: 'report'
      request: BatchBookingRequest
      rows: BatchReportRow[]
      /** The cards of the requests sent: piled in a toast once the report is left. */
      cards: BookingTable__MaterialBookingFragment[]
    }

export type BatchBooking = {
  availability: BatchBookingAvailability
  /** The community the requests are made for; null: the person, in their own name. */
  borrowerName: string | null
  /** The bookings space of the context: "Mes réservations" or the community's. */
  bookingsPath: string
  /** The page of a sent request, in the bookings space of the context. */
  bookingPath: (uuid: string) => string
  step: BatchStep
  pending: boolean
  /** "Book the N at once": the confirmation of these lines. */
  book: (request: BatchBookingRequest) => void
  /** The composition chosen in the panel of a line with variants. */
  setVariantLines: (
    materialId: string,
    variantLines: VariantLineDraft[]
  ) => void
  /**
   * The confirmation's "Send": the insurance guard, then `createBookingBatch`. The details the
   * confirmation already fetched spare asking the materials again.
   */
  send: (message: string, detailsOf?: BatchLineDetailsOf) => void
  /** Back to the lines of the combination. */
  back: () => void
  /**
   * The report is left (closed, or a link followed): the requests it sent are piled in a toast
   * then, not while the report is up, so that the toast never covers it. Idempotent.
   */
  leaveReport: () => void
}

export const batchBookingAvailability = (
  dated: boolean,
  isNetwork: boolean
): BatchBookingAvailability =>
  isNetwork ? 'networkContext' : dated ? 'ready' : 'needsDates'

const TOASTS = 'toasts:pooling.search.v2.batch'
const NO_DETAILS: BatchLineDetailsOf = new Map()

/**
 * "Book the N at once" (US-28, COM-281): one booking request per line of the combination, in
 * the name of the global context (the API reads it from the `X-Communo-Context-Iri` header),
 * on the period the availability was computed on, with a common message. The batch is not
 * atomic: each line is sent or fails on its own. The requests sent are shown as a pile of
 * cards in a toast; when every line went, the dialog closes (`onAllSent`) and the toast shows
 * at once, else the dialog lists the lines that failed, each with its material page,
 * pre-filled, to book it by hand, and the toast waits for the report to be left.
 *
 * Dates go as `Y-m-d`, as the period step of the material page sends a day booking: the first
 * and the last day, both included.
 */
export const useBatchBooking = ({
  dated,
  onAllSent,
}: {
  dated: boolean
  /** Every line was sent: the dialog has nothing left to show. */
  onAllSent?: () => void
}): BatchBooking => {
  const { t } = useTranslation()
  const auth = useAuth()
  const track = useSearchTracking()
  const { contextIri, contextName, isCircle, isNetwork } = useContext()
  const { generateContextualPath } = useContextualPath()
  const [step, setStep] = useState<BatchStep>({ kind: 'combination' })
  // The step as of now, for `leaveReport` to act once whoever calls it in the same tick.
  const stepRef = useRef(step)
  stepRef.current = step
  const [checking, setChecking] = useState(false)
  const blockersOf = useInsuranceBlockers()
  const [createBatch, { loading }] = useMutation(
    SearchCreateBookingBatchDocument
  )
  const borrowerName = isCircle ? (contextName ?? null) : null
  const bookingsPath = generateContextualPath('bookingsRequests')

  const book = useCallback(
    (request: BatchBookingRequest) => setStep({ kind: 'confirm', request }),
    []
  )
  const back = useCallback(() => setStep({ kind: 'combination' }), [])
  const setVariantLines = useCallback(
    (materialId: string, variantLines: VariantLineDraft[]) =>
      setStep((current) =>
        current.kind === 'confirm'
          ? {
              kind: 'confirm',
              request: withVariantLines(
                current.request,
                materialId,
                variantLines
              ),
            }
          : current
      ),
    []
  )

  const leaveReport = useCallback(() => {
    const current = stepRef.current
    if (current.kind !== 'report') {
      return
    }
    stepRef.current = { kind: 'combination' }
    setStep(stepRef.current)
    if (current.cards.length > 0) {
      showBatchSuccessToast({
        cards: current.cards,
        bookingsPath,
        borrowerName,
      })
    }
  }, [bookingsPath, borrowerName])

  const send = useCallback(
    async (message: string, detailsOf: BatchLineDetailsOf = NO_DETAILS) => {
      if (step.kind !== 'confirm' || loading || checking) {
        return
      }
      const { request } = step
      setChecking(true)
      const blockers = await blockersOf(request, detailsOf).finally(() =>
        setChecking(false)
      )
      if (blockers.length > 0) {
        setStep({
          kind: 'insurance',
          request,
          blockers,
          uploadPath: getInsuranceUploadPath(auth.user, contextIri, isCircle),
        })
        return
      }

      try {
        const { data } = await createBatch({
          variables: {
            linesJson: batchLinesJson(request.lines),
            message: message.trim() === '' ? null : message.trim(),
            startDate: request.from,
            endDate: request.to,
          },
        })
        const batch = data?.createBookingBatch?.bookingBatch
        if (!batch) {
          throw new Error('createBookingBatch answered no batch')
        }
        const rows = parseBatchReport(batch.reportJson, request.lines)
        const sent = countSent(rows)
        track('search_batch_booked', {
          line_count: rows.length,
          success_count: sent,
          failure_count: rows.length - sent,
        })
        const cards = batchBookingCards(
          rows,
          request,
          borrowerOf(auth.user, isCircle ? contextIri : null, contextName)
        )
        const outcome = batchOutcome(rows)
        if (outcome === 'sent') {
          // Nothing left to say here: the requests are in the toast.
          showBatchSuccessToast({ cards, bookingsPath, borrowerName })
          setStep({ kind: 'combination' })
          onAllSent?.()
          return
        }
        // The report says what failed (no toast over it); the pile of the sent ones shows
        // once the report is left.
        setStep({ kind: 'report', request, rows, cards })
      } catch {
        // The whole batch was refused (dates, context, a network failure): nothing was sent,
        // the confirmation stays for another try.
        toast.error(t(`${TOASTS}.error`))
      }
    },
    [
      step,
      loading,
      checking,
      blockersOf,
      auth.user,
      contextIri,
      contextName,
      isCircle,
      createBatch,
      track,
      bookingsPath,
      borrowerName,
      onAllSent,
      t,
    ]
  )

  return {
    availability: batchBookingAvailability(dated, isNetwork),
    borrowerName,
    bookingsPath,
    bookingPath: (uuid) => generateContextualPath('bookingShow', { uuid }),
    step,
    pending: loading || checking,
    book,
    setVariantLines,
    send: (message, detailsOf) => void send(message, detailsOf),
    back,
    leaveReport,
  }
}
