import { Box, Stack, Text } from '@chakra-ui/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBellRing, LuMegaphone } from 'react-icons/lu'

import { Button } from '@/components/ui/button'

import type { MaterialLinkCriteria } from '../materialLink'
import { useBatchSheet } from './BatchBookingSteps'
import { CombinationLines } from './CombinationLines'
import { ReasonedButton } from './ReasonedButton'
import { type StockCombination, withoutLines } from './stockCombination'
import { type CoverOf, noCovers, noOwners, type OwnerOf } from './stockOwners'
import { StockSheet } from './StockSheet'
import { STOCK_KEY, stockUnit, takenQuantity } from './stockText'
import type { BatchBooking } from './useBatchBooking'

/** Where the distances of the combination are measured from. */
export type StockOrigin =
  { kind: 'circle'; name: string } | { kind: 'user' | 'explicit' | 'none' }

type Props = {
  open: boolean
  onClose: () => void
  isMobile: boolean
  combination: StockCombination
  origin: StockOrigin
  linkCriteria: MaterialLinkCriteria
  /** The logo or avatar of who lends each line (`stockOwners` of the page's hits). */
  ownerOf?: OwnerOf
  /** The main picture of each line's material (`stockCovers` of the page's hits). */
  coverOf?: CoverOf
  /** "Create an alert (instead)": the save dialog of the search, its alert box ticked. */
  onCreateAlert: () => void
  batch: BatchBooking
}

const NONE: ReadonlySet<string> = new Set()

const PILL = {
  minH: '11',
  rounded: 'full',
  borderWidth: '2px',
  fontWeight: 'bold',
  whiteSpace: 'normal',
} as const

/**
 * The combination of the stock need banner (US-27): "40 chairs in 3 pickups", one numbered line
 * per lender in the order of the loop, the recap ("40 units · 3 pickups · 24 km loop"), the
 * single pickup the combination beats if any, then "Create an alert instead" and "Book the 3 at once" (US-28). When
 * even the nearest lenders fall short, a box says what is missing, with "Create an alert" and
 * "Publish a request" — disabled, coming with Epic COM-253. A sheet from the bottom on mobile.
 *
 * Each line has an "Include" switch (COM-279): a line left out greys, the recap and "Book the
 * N at once" count the lines kept, and only these go to `createBookingBatch`. The choice is
 * forgotten when the dialog opens again or the combination changes.
 *
 * "Book the N at once" then leads, in the same sheet, to the confirmation, the insurance the
 * borrower may lack, and the lines that failed (`BatchBookingSteps`); when every line went,
 * the sheet closes (`StockNeed`) and the requests are in a toast.
 */
export const CombinationDialog = ({
  open,
  onClose,
  isMobile,
  combination,
  origin,
  linkCriteria,
  ownerOf = noOwners,
  coverOf = noCovers,
  onCreateAlert,
  batch,
}: Props) => {
  const { t } = useTranslation()
  const unit = stockUnit(t)
  const { needed, missing, covered, pickups, computedOn } = combination
  const taken = takenQuantity(combination)
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(NONE)
  useEffect(() => {
    // Another combination, or the dialog opened again: every line is in.
    setExcluded(NONE)
  }, [combination, open])
  const effective = useMemo(
    () => withoutLines(combination, excluded),
    [combination, excluded]
  )
  const toggleLine = useCallback(
    (materialId: string, included: boolean) =>
      setExcluded((current) => {
        const next = new Set(current)
        if (included) {
          next.delete(materialId)
        } else {
          next.add(materialId)
        }
        return next
      }),
    []
  )
  // Closing on a report (a partial failure) leaves it: its pile of requests shows then.
  const { leaveReport } = batch
  const close = useCallback(() => {
    leaveReport()
    onClose()
  }, [leaveReport, onClose])
  // The batch booking's steps (US-28) take the sheet over: confirmation, insurance, report.
  const sheet = useBatchSheet(batch, close)
  const stepKind = batch.step.kind
  const bodyRef = useRef<HTMLDivElement>(null)
  const shownStep = useRef(stepKind)
  useEffect(() => {
    // The button that moved to the next step is gone: the focus goes to the new content.
    if (shownStep.current !== stepKind) {
      shownStep.current = stepKind
      // The new step starts at its top, whatever the previous one was scrolled to.
      bodyRef.current?.parentElement?.scrollTo?.({ top: 0 })
      bodyRef.current?.focus({ preventScroll: true })
    }
  }, [stepKind])

  const title = covered
    ? t(`${STOCK_KEY}.dialog.title`, {
        count: pickups,
        quantity: needed,
        unit: unit(needed),
      })
    : t(`${STOCK_KEY}.dialog.insufficientTitle`, {
        quantity: needed,
        unit: unit(needed),
      })
  const description = [
    origin.kind === 'circle'
      ? t(`${STOCK_KEY}.dialog.origin.circle`, { name: origin.name })
      : t(`${STOCK_KEY}.dialog.origin.${origin.kind}`),
    pickups > 1 && combination.tourKm !== null
      ? t(`${STOCK_KEY}.dialog.order`)
      : null,
    pickups > 0 ? t(`${STOCK_KEY}.dialog.distinct`) : null,
  ]
    .filter(Boolean)
    .join(' ')

  const bookHint =
    batch.availability === 'networkContext'
      ? t(`${STOCK_KEY}.dialog.bookNetwork`)
      : batch.availability === 'needsDates'
        ? t(`${STOCK_KEY}.dialog.bookNeedsDates`)
        : null
  const book = (
    <ReasonedButton
      {...PILL}
      reason={bookHint}
      width={{ base: 'full', md: 'auto' }}
      bg="brand.solid"
      color="brand.contrast"
      borderColor="fg"
      loading={batch.pending}
      // The period the availability of the lines was computed on, not the URL's: the API
      // leaves out a period it cannot ask (`isAskablePeriod`), and the requests must match
      // what the dialog shows.
      onClick={() =>
        computedOn.from &&
        batch.book({
          lines: effective.lines.map((line) => ({
            materialId: line.materialId,
            slug: line.slug,
            name: line.name,
            lenderLabel: line.lender.label,
            quantity: line.take,
            cover: coverOf(line),
            owner: ownerOf(line),
            variantLines: [],
          })),
          from: computedOn.from,
          to: computedOn.to ?? computedOn.from,
        })
      }
    >
      {t(`${STOCK_KEY}.dialog.bookAll`, { count: effective.pickups })}
    </ReasonedButton>
  )
  const alert = (label: string) => (
    <Button
      {...PILL}
      variant="outline"
      borderColor="border"
      bg="bg.panel"
      color="fg"
      width={{ base: 'full', md: 'auto' }}
      onClick={onCreateAlert}
    >
      <LuBellRing aria-hidden />
      {label}
    </Button>
  )
  // A published request "Who can lend us…?" is Epic COM-253.
  const publish = (
    <ReasonedButton
      {...PILL}
      reason={t(`${STOCK_KEY}.dialog.comingSoon`)}
      variant="outline"
      borderColor="border"
      width={{ base: 'full', md: 'auto' }}
    >
      <LuMegaphone aria-hidden />
      {t(`${STOCK_KEY}.dialog.publishRequest`)}
    </ReasonedButton>
  )

  const footer = (
    <Stack
      direction={{ base: 'column', md: 'row' }}
      justify="flex-end"
      gap={3}
      width="full"
    >
      {covered ? (
        <>
          {isMobile ? null : alert(t(`${STOCK_KEY}.dialog.createAlertInstead`))}
          {book}
          {isMobile ? alert(t(`${STOCK_KEY}.dialog.createAlertInstead`)) : null}
        </>
      ) : (
        <>
          {publish}
          {alert(t(`${STOCK_KEY}.dialog.createAlert`))}
        </>
      )}
    </Stack>
  )

  const combinationBody = (
    <Stack gap={4}>
      {!covered && (
        <Box
          px={4}
          py={3}
          rounded="xl"
          borderWidth="2px"
          borderColor="red.emphasized"
          bg="red.subtle"
          color="fg"
          data-testid="stock-missing"
        >
          <Text fontWeight="bold">
            {t(`${STOCK_KEY}.dialog.missingTitle`, {
              count: missing,
              unit: unit(missing),
            })}
          </Text>
          <Text textStyle="sm">
            {taken > 0
              ? t(`${STOCK_KEY}.dialog.missingText`, {
                  found: taken,
                  quantity: needed,
                  unit: unit(needed),
                })
              : t(`${STOCK_KEY}.dialog.missingNone`)}
          </Text>
        </Box>
      )}
      <CombinationLines
        combination={combination}
        effective={effective}
        excluded={excluded}
        onToggle={covered ? toggleLine : null}
        ownerOf={ownerOf}
        linkCriteria={linkCriteria}
      />
    </Stack>
  )

  return (
    <StockSheet
      open={open}
      onClose={close}
      isMobile={isMobile}
      title={sheet?.title ?? title}
      description={sheet?.description ?? description}
      footer={sheet?.footer ?? footer}
      closeLabel={t(`${STOCK_KEY}.dialog.close`)}
    >
      <Box
        ref={bodyRef}
        tabIndex={-1}
        outline="none"
        // Named after the step, so that the focus moved here says where the person is.
        role={sheet ? 'group' : undefined}
        aria-label={sheet?.title}
      >
        {sheet?.body ?? combinationBody}
      </Box>
    </StockSheet>
  )
}
