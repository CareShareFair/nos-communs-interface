import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useApolloClient, useMutation, useQuery } from '@apollo/client/react'
import { Spinner, Stack } from '@chakra-ui/react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuX } from 'react-icons/lu'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { Button } from '@/components/ui/button'
import { LazyUploadBookingDocumentDialog } from '@/components/views/pooling/my/booking/document/external/LazyUploadBookingDocumentDialog'
import {
  ChangeStatusDocument,
  MaterialBookingDocument,
} from '@/graphql/api/generated'
import {
  ConfirmationEtapeDialog,
  type EtapeAConfirmer,
} from '@/nosCommuns/ConfirmationEtapeDialog'

import {
  type BlockedStatusAction,
  BlockedStatusActionButton,
} from './BlockedStatusActionButton'
import { BookingCancelRejectDialog } from './BookingCancelRejectDialog'
import { BookingConsumableReturnDialog } from './BookingConsumableReturnDialog'
import { BookingPickUpDialog } from './BookingPickUpDialog'
import { BookingReturnWithChecklistDialog } from './BookingReturnWithChecklistDialog'
import {
  canPickUp,
  PICK_UP_ACTION,
  pickUpChecklist,
  primaryStatusAction,
  returnDialogContent,
  statusActionLabelContext,
  visibleStatusActions,
} from './bookingStatusActionUtils'
import { BookingStatusActionButtonBooking, Props } from './types'
import { useBookingActionFeedback } from './useBookingActionFeedback'
import { useExternalDocumentPrompt } from './useExternalDocumentPrompt'
import { usePickUpAction } from './usePickUpAction'

const NO_BLOCKED_ACTIONS: BlockedStatusAction[] = []

/**
 * The status actions of a booking. Given only the list row (`actionBooking`), it shows the
 * buttons from the row and loads the full booking on click, for the dialogs and the feedback:
 * a list of bookings then costs no request per row.
 */
export const BookingStatusActionButton = ({
  id,
  booking: bookingProp,
  actionBooking,
  blockedActions: blockedActionsProp = NO_BLOCKED_ACTIONS,
  stacked = false,
  primaryOnly = false,
  listingType,
}: Props) => {
  // Nos Communs : une ligne de liste ne montre ni les actions bloquées ni les secondaires.
  const blockedActions = primaryOnly ? NO_BLOCKED_ACTIONS : blockedActionsProp
  const { t } = useTranslation()
  const client = useApolloClient()
  const [returnDialogOpen, setReturnDialogOpen] = useState(false)
  const [cancelRejectDialogOpen, setCancelRejectDialogOpen] = useState(false)
  const [pendingAction, setPendingAction] = useState<
    'cancel' | 'reject' | null
  >(null)
  const [busyAction, setBusyAction] = useState<string | null>(null)
  // Nos Communs : « Êtes-vous sûr ? » avant la remise ou le retour (voir ConfirmationEtapeDialog).
  const [etapeAConfirmer, setEtapeAConfirmer] = useState<{
    etape: EtapeAConfirmer
    booking: BookingStatusActionButtonBooking
  } | null>(null)
  const [loadedBooking, setLoadedBooking] =
    useState<BookingStatusActionButtonBooking | null>(null)
  const { data, loading } = useQuery(MaterialBookingDocument, {
    variables: { id },
    skip: !!bookingProp || !!actionBooking,
  })
  // Once a list row loaded the booking, its dialogs follow it in the cache (checklist items
  // validated, files added) without another request.
  const { data: watched } = useQuery(MaterialBookingDocument, {
    variables: { id },
    skip: !actionBooking || !loadedBooking,
    fetchPolicy: 'cache-only',
  })
  const [changeStatus] = useMutation(ChangeStatusDocument, {
    update() {
      refetchActiveApolloQueries(client)
    },
  })

  const fullBooking =
    bookingProp ??
    data?.materialBooking ??
    watched?.materialBooking ??
    loadedBooking
  // The buttons follow the booking as the caller shows it (a list row stays up to date).
  const shownBooking = bookingProp ?? actionBooking ?? data?.materialBooking
  const externalDocument = useExternalDocumentPrompt(id)
  const feedback = useBookingActionFeedback(id)
  const pickUp = usePickUpAction(id)

  // A list row loads the booking afresh on each click: what it needs (return checklist,
  // contract) changes with the status, and the row does not watch it.
  const loadFullBooking = async () => {
    if (bookingProp) {
      return bookingProp
    }
    if (!actionBooking && data?.materialBooking) {
      return data.materialBooking
    }
    const result = await client.query({
      query: MaterialBookingDocument,
      variables: { id },
      fetchPolicy: 'network-only',
    })
    const loaded = result.data?.materialBooking ?? null
    setLoadedBooking(loaded)
    return loaded
  }

  const onAction = async (
    action: string,
    booking: BookingStatusActionButtonBooking,
    message?: string
  ) => {
    feedback.started(action, booking)
    try {
      const r = await changeStatus({
        variables: { id, transition: action, message: message || undefined },
      })
      if (r.data?.changeStatusMaterialBooking?.materialBooking === null) {
        feedback.failed(action, booking)
        return
      }
      // The upload dialog replaces the confetti, which would burst over it.
      const prompted = externalDocument.promptAfter(action, booking)
      feedback.succeeded(action, booking, {
        newStatus: r.data?.changeStatusMaterialBooking?.materialBooking?.status,
        celebrate: action !== 'cancel' && action !== 'reject' && !prompted,
      })
    } catch (error: unknown) {
      // Workflow guards answer with a translated message (e.g. a variant conflict).
      const guardMessage = CombinedGraphQLErrors.is(error)
        ? error.errors[0]?.message
        : undefined
      feedback.failed(action, booking, guardMessage)
    }
  }

  /** Loads what the action needs, keeping its button busy until the change is done. */
  const withFullBooking = async (
    action: string,
    run: (booking: BookingStatusActionButtonBooking) => Promise<void> | void
  ) => {
    setBusyAction(action)
    try {
      let booking: BookingStatusActionButtonBooking | null = null
      try {
        booking = await loadFullBooking()
      } catch (error: unknown) {
        feedback.failed(
          action,
          null,
          CombinedGraphQLErrors.is(error) ? error.errors[0]?.message : undefined
        )
        return
      }
      if (!booking) {
        feedback.failed(action, null)
        return
      }
      await run(booking)
    } finally {
      setBusyAction(null)
    }
  }

  const actions = useMemo(() => {
    const all = visibleStatusActions(shownBooking?.statusTransitionAvailables, {
      endDate:
        shownBooking?.currentOccurrence?.endDate ?? shownBooking?.endDate,
      blockedActions,
      pickUp: canPickUp(shownBooking),
      // Nos Communs : retour anticipé possible une fois l'objet remis (hors récurrence).
      pickedUp:
        !shownBooking?.currentOccurrence && Boolean(shownBooking?.pickedUpAt),
    })
    return primaryOnly ? primaryStatusAction(all) : all
  }, [shownBooking, blockedActions, primaryOnly])

  const { checklistItems, consumableLines } = returnDialogContent(fullBooking)
  const returnLines = consumableLines.map((line) => ({
    id: line.id,
    quantity: line.quantity,
    materialOption: line.materialOption,
  }))

  const onClick = (action: string) => {
    if (action === 'cancel' || action === 'reject') {
      setPendingAction(action)
      setCancelRejectDialogOpen(true)
      return
    }
    void withFullBooking(action, async (booking) => {
      if (action === PICK_UP_ACTION) {
        if (pickUpChecklist(booking).length === 0) {
          setEtapeAConfirmer({ etape: 'remise', booking })
          return
        }
        await pickUp.start(booking)
        return
      }
      const toReturn = returnDialogContent(booking)
      if (
        action === 'return' &&
        (toReturn.checklistItems.length > 0 ||
          toReturn.consumableLines.length > 0)
      ) {
        setReturnDialogOpen(true)
        return
      }
      if (action === 'return') {
        setEtapeAConfirmer({ etape: 'retour', booking })
        return
      }
      await onAction(action, booking)
    })
  }

  const handleEtapeConfirmee = async () => {
    const confirmee = etapeAConfirmer
    setEtapeAConfirmer(null)
    if (!confirmee) return
    const action = confirmee.etape === 'remise' ? PICK_UP_ACTION : 'return'
    setBusyAction(action)
    try {
      if (confirmee.etape === 'remise') {
        await pickUp.start(confirmee.booking)
      } else {
        await onAction('return', confirmee.booking)
      }
    } finally {
      setBusyAction(null)
    }
  }

  const handleCancelRejectConfirm = (message: string) => {
    const action = pendingAction
    setCancelRejectDialogOpen(false)
    setPendingAction(null)
    if (action) {
      void withFullBooking(action, (booking) =>
        onAction(action, booking, message)
      )
    }
  }

  const onReturnWithConsumablesDone = () => {
    refetchActiveApolloQueries(client)
    feedback.returned(fullBooking)
  }

  return (
    <>
      {actions.length > 0 || blockedActions.length > 0 ? (
        <Stack
          ref={externalDocument.actionsRef}
          direction={stacked ? 'column' : 'row'}
          gap={2}
          alignSelf={stacked ? 'stretch' : 'center'}
          align={stacked ? 'stretch' : 'center'}
          wrap="wrap"
        >
          {actions.map((action) => {
            const isConfirm = action === 'confirm' || action === 'accept'
            const isNegative = action === 'cancel' || action === 'reject'
            const isPositive = [
              'confirm',
              'apply',
              'return',
              'accept',
              PICK_UP_ACTION,
            ].includes(action)
            return (
              <Button
                variant={isPositive ? 'solid' : 'outline'}
                colorPalette={
                  isConfirm ? 'yellow' : isPositive ? 'green' : 'red'
                }
                size={
                  stacked ? 'sm' : isNegative ? 'xs' : isConfirm ? 'md' : 'sm'
                }
                key={`action-${action}`}
                {...(stacked
                  ? { whiteSpace: 'normal', h: 'auto', minH: 8, py: 1.5 }
                  : {})}
                loading={busyAction === action}
                disabled={busyAction !== null && busyAction !== action}
                onClick={() => onClick(action)}
              >
                {isNegative && <LuX />}
                {isConfirm && <LuCheck />}
                {t('pooling.booking.action', {
                  context: statusActionLabelContext(action, listingType),
                })}
              </Button>
            )
          })}
          {blockedActions.map((blocked) => (
            <BlockedStatusActionButton
              key={`blocked-${blocked.action}`}
              {...blocked}
            />
          ))}
        </Stack>
      ) : loading ? (
        <Spinner />
      ) : null}
      <BookingCancelRejectDialog
        open={cancelRejectDialogOpen}
        onOpenChange={(open) => {
          setCancelRejectDialogOpen(open)
          if (!open) setPendingAction(null)
        }}
        action={pendingAction ?? 'cancel'}
        onConfirm={handleCancelRejectConfirm}
      />
      <LazyUploadBookingDocumentDialog {...externalDocument.dialogProps} />
      <ConfirmationEtapeDialog
        etape={etapeAConfirmer?.etape ?? null}
        onConfirm={() => void handleEtapeConfirmee()}
        onClose={() => setEtapeAConfirmer(null)}
      />
      {fullBooking ? (
        <BookingPickUpDialog
          open={pickUp.dialogOpen}
          onOpenChange={pickUp.setDialogOpen}
          bookingId={id}
          items={pickUpChecklist(fullBooking)}
          loading={pickUp.submitting}
          onConfirm={() => void pickUp.confirm(fullBooking)}
        />
      ) : null}
      {fullBooking && checklistItems.length > 0 ? (
        <BookingReturnWithChecklistDialog
          open={returnDialogOpen}
          onOpenChange={setReturnDialogOpen}
          bookingId={id}
          occurrenceId={fullBooking.currentOccurrence?.id ?? undefined}
          checklistItems={checklistItems as any}
          lines={returnLines}
          onCompleted={onReturnWithConsumablesDone}
        />
      ) : fullBooking && consumableLines.length > 0 ? (
        <BookingConsumableReturnDialog
          open={returnDialogOpen}
          onOpenChange={setReturnDialogOpen}
          bookingId={id}
          occurrenceId={fullBooking.currentOccurrence?.id ?? undefined}
          lines={returnLines}
          onCompleted={onReturnWithConsumablesDone}
        />
      ) : null}
    </>
  )
}
