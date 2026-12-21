import { Button as ChakraButton, List, Stack, Text } from '@chakra-ui/react'
import { type MouseEvent, type ReactNode, useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuSend } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { Link, useNavigate } from '@/routing'

import {
  BATCH_KEY,
  batchOutcome,
  batchSummary,
  countSent,
} from './batchBooking'
import { BatchBookingConfirm } from './BatchBookingConfirm'
import { BatchBookingFailures } from './BatchBookingFailures'
import { incompleteLines } from './batchLineDetails'
import { BatchLineDrawer } from './BatchLineDrawer'
import { ReasonedButton } from './ReasonedButton'
import { stockUnit } from './stockText'
import type { BatchBooking } from './useBatchBooking'
import { useBatchLineDetails } from './useBatchLineDetails'

/** What the combination's sheet shows at a step of the batch booking. */
export type BatchSheet = {
  title: string
  description: ReactNode
  body: ReactNode
  footer: ReactNode
}

const PILL = {
  minH: '11',
  rounded: 'full',
  borderWidth: '2px',
  fontWeight: 'bold',
  whiteSpace: 'normal',
  width: { base: 'full', md: 'auto' },
} as const

const SECONDARY = {
  ...PILL,
  variant: 'outline',
  borderColor: 'border',
  bg: 'bg.panel',
  color: 'fg',
} as const

const PRIMARY = {
  ...PILL,
  bg: 'brand.solid',
  color: 'brand.contrast',
  borderColor: 'fg',
} as const

const Footer = ({ children }: { children: ReactNode }) => (
  <Stack
    direction={{ base: 'column-reverse', md: 'row' }}
    justify="flex-end"
    gap={3}
    width="full"
  >
    {children}
  </Stack>
)

/**
 * The steps of "Book the N at once" (US-28, COM-281) in the combination's sheet: the
 * confirmation (with the panel of a line's variants), the insurance the borrower lacks, then
 * the lines that failed — when every line went, the sheet closes and the requests are in a
 * toast; after a partial failure, the pile of the requests sent shows once the report is left
 * (`onClose` of the sheet, or one of its links). Null at the combination itself. The common
 * message is kept here, so that it survives a trip back to the lines.
 */
export const useBatchSheet = (
  batch: BatchBooking,
  onClose: () => void
): BatchSheet | null => {
  const { t, i18n } = useTranslation()
  const [message, setMessage] = useState('')
  const [pickedId, setPickedId] = useState<string | null>(null)
  const navigate = useNavigate()
  // A link of the report closes the sheet first (its pile of requests shows then), and only
  // then navigates: a route change from an open dialog can be cancelled.
  const leaveTo = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, to: string) => {
      event.preventDefault()
      onClose()
      window.setTimeout(() => navigate(to), 150)
    },
    [onClose, navigate]
  )
  const { step, borrowerName } = batch
  const request = step.kind === 'confirm' ? step.request : null
  const details = useBatchLineDetails(request?.lines ?? null)
  const back = (
    <Button {...SECONDARY} onClick={batch.back}>
      {t(`${BATCH_KEY}.confirm.back`)}
    </Button>
  )

  if (step.kind === 'confirm') {
    const count = step.request.lines.length
    const incomplete = incompleteLines(step.request, details.detailsOf)
    const reason = details.loading
      ? t(`${BATCH_KEY}.confirm.checking`)
      : incomplete.length > 0
        ? t(`${BATCH_KEY}.confirm.incomplete`, { count: incomplete.length })
        : null
    const picked =
      step.request.lines.find((line) => line.materialId === pickedId) ?? null
    const send = () => {
      if (!reason) {
        batch.send(message, details.detailsOf)
      }
    }

    return {
      title: borrowerName
        ? t(`${BATCH_KEY}.confirm.title`, { count, name: borrowerName })
        : t(`${BATCH_KEY}.confirm.titleSelf`, { count }),
      description: t(`${BATCH_KEY}.confirm.description`),
      body: (
        <>
          <BatchBookingConfirm
            request={step.request}
            detailsOf={details.detailsOf}
            message={message}
            onMessageChange={setMessage}
            onSubmit={send}
            onPick={(line) => setPickedId(line.materialId)}
          />
          <BatchLineDrawer
            line={picked}
            details={
              picked ? details.detailsOf.get(picked.materialId) : undefined
            }
            request={step.request}
            onClose={() => setPickedId(null)}
            onChange={batch.setVariantLines}
          />
        </>
      ),
      footer: (
        <Footer>
          {back}
          <ReasonedButton
            {...PRIMARY}
            reason={reason}
            loading={batch.pending}
            onClick={send}
          >
            <LuSend aria-hidden />
            {t(`${BATCH_KEY}.confirm.send`, { count })}
          </ReasonedButton>
        </Footer>
      ),
    }
  }

  if (step.kind === 'insurance') {
    return {
      title: t('pooling.booking.insuranceRequired.title'),
      description: t('pooling.booking.insuranceRequired.description'),
      body: (
        <Stack gap={2}>
          <Text fontWeight="bold">{t(`${BATCH_KEY}.insurance.materials`)}</Text>
          <List.Root ps={5} gap={1}>
            {step.blockers.map((name) => (
              <List.Item key={name}>{name}</List.Item>
            ))}
          </List.Root>
        </Stack>
      ),
      footer: (
        <Footer>
          {back}
          <ChakraButton {...PRIMARY} asChild>
            <Link to={step.uploadPath}>
              {t('pooling.booking.insuranceRequired.cta')}
            </Link>
          </ChakraButton>
        </Footer>
      ),
    }
  }

  if (step.kind === 'report') {
    const total = step.rows.length
    const count = countSent(step.rows)
    const outcome = batchOutcome(step.rows)

    return {
      title:
        outcome === 'partial'
          ? t(`${BATCH_KEY}.report.titlePartial`, { count, total })
          : t(`${BATCH_KEY}.report.titleFailed`, { count: total }),
      // Whose name the requests went in is in the title of the confirmation already seen.
      description:
        outcome === 'partial'
          ? t(`${BATCH_KEY}.report.partial`)
          : batchSummary(step.request, {
              t,
              locale: i18n?.language ?? 'fr',
              unit: stockUnit(t),
            }),
      body: (
        <BatchBookingFailures
          request={step.request}
          rows={step.rows}
          onNavigate={leaveTo}
        />
      ),
      footer: (
        <Footer>
          <Button {...SECONDARY} onClick={onClose}>
            {t(`${BATCH_KEY}.report.close`)}
          </Button>
          {count > 0 && (
            <ChakraButton {...PRIMARY} asChild>
              <Link
                to={batch.bookingsPath}
                onClick={(event) => leaveTo(event, batch.bookingsPath)}
              >
                {borrowerName
                  ? t(`${BATCH_KEY}.report.bookingsOf`, { name: borrowerName })
                  : t(`${BATCH_KEY}.report.bookings`)}
              </Link>
            </ChakraButton>
          )}
        </Footer>
      ),
    }
  }

  return null
}
