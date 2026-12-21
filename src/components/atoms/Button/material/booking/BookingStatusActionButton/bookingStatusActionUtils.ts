import { ChecklistItemType, ChecklistType } from '@/graphql/api/generated'

import type { BlockedStatusAction } from './BlockedStatusActionButton'
import type { BookingStatusActionButtonBooking } from './types'

/** Not a workflow transition: the lender records that the borrower took the material. */
export const PICK_UP_ACTION = 'pick_up'

/** The status a booking lands in after a transition, for the success toast's card. */
export function statusAfterBookingAction(action: string): string {
  switch (action) {
    case 'apply':
      return 'pending'
    case 'confirm':
    case 'accept':
      return 'confirmed'
    case 'cancel':
      return 'canceled'
    case 'reject':
      return 'rejected'
    case 'return':
      return 'returned'
    case 'close':
      return 'closed'
    case 'counter_proposal':
      return 'counter_proposal'
    case PICK_UP_ACTION:
      return 'confirmed'
    default:
      return 'pending'
  }
}

function isPastEndDate(rawEndDate: string | null | undefined, now: Date) {
  if (!rawEndDate) {
    return false
  }
  const endDate = new Date(rawEndDate)
  if (Number.isNaN(endDate.getTime())) {
    return false
  }
  return endDate.getTime() < now.getTime()
}

/**
 * Whether the lender can record the handover, as the API allows it: a confirmed booking not
 * handed over yet, starting tomorrow at the latest. "return" is the lender's own transition of a
 * confirmed booking, so it tells the lender apart from the borrower.
 */
export function canPickUp(
  booking:
    | {
        status: string
        startDate?: string | null
        pickedUpAt?: string | null
        statusTransitionAvailables?: unknown
        currentOccurrence?: {
          startDate?: string | null
          pickedUpAt?: string | null
        } | null
      }
    | null
    | undefined,
  now: Date = new Date()
): boolean {
  if (!booking || booking.status !== 'confirmed') {
    return false
  }
  const pickedUpAt = booking.currentOccurrence
    ? booking.currentOccurrence.pickedUpAt
    : booking.pickedUpAt
  if (pickedUpAt) {
    return false
  }
  const transitions = booking.statusTransitionAvailables
  if (!Array.isArray(transitions) || !transitions.includes('return')) {
    return false
  }
  const rawStartDate = booking.currentOccurrence
    ? booking.currentOccurrence.startDate
    : booking.startDate
  if (!rawStartDate) {
    return false
  }
  const start = new Date(rawStartDate)
  const latestStart = new Date(now)
  latestStart.setHours(0, 0, 0, 0)
  latestStart.setDate(latestStart.getDate() + 2)
  return start.getTime() < latestStart.getTime()
}

/**
 * The transitions shown as buttons, the main one last: blocked ones are shown apart, counter
 * proposals have their own entry point, and "close" waits for the end of the booking; "return"
 * too, unless the material was handed over (Nos Communs: early return).
 * The handover, when possible, comes last: it is the next step of a confirmed booking.
 */
export function visibleStatusActions(
  transitions: readonly string[] | null | undefined,
  {
    endDate,
    blockedActions,
    pickUp = false,
    pickedUp = false,
    now = new Date(),
  }: {
    endDate: string | null | undefined
    blockedActions: readonly BlockedStatusAction[]
    pickUp?: boolean
    /**
     * Nos Communs (14 décembre 2026) : l'objet a été remis (réservation non récurrente). Son
     * retour peut alors être enregistré avant la date de fin prévue : l'objet rendu en avance
     * redevient réservable tout de suite (l'API ne bloque plus les jours d'un prêt rendu).
     */
    pickedUp?: boolean
    now?: Date
  }
): string[] {
  if (!Array.isArray(transitions)) {
    return pickUp ? [PICK_UP_ACTION] : []
  }
  const ended = isPastEndDate(endDate, now)
  const isConfirm = (action: string) =>
    action === 'confirm' || action === 'accept'

  return transitions
    .filter((action) => {
      if (blockedActions.some((blocked) => blocked.action === action)) {
        return false
      }
      if (action === 'counter_proposal') {
        return false
      }
      if (action === 'return' && !ended && !pickedUp) {
        return false
      }
      if (action === 'close' && !ended) {
        return false
      }
      return true
    })
    .sort((a, b) => Number(isConfirm(a)) - Number(isConfirm(b)))
    .concat(pickUp ? [PICK_UP_ACTION] : [])
}

/**
 * Nos Communs (17 décembre 2026) : sur une ligne de liste, un seul bouton, l'étape suivante, dans
 * cet ordre de priorité (l'ordre des transitions vient de l'API) : accepter, demander, remettre,
 * confirmer le retour, puis clôturer. Refuser ou annuler ne sont jamais seuls sur la ligne : ces
 * choix restent sur la page de la réservation.
 */
const PRIORITE_ETAPE_SUIVANTE = [
  'confirm',
  'accept',
  'apply',
  PICK_UP_ACTION,
  'return',
  'close',
]

export function primaryStatusAction(actions: readonly string[]): string[] {
  const suivante = PRIORITE_ETAPE_SUIVANTE.find((action) =>
    actions.includes(action)
  )
  return suivante ? [suivante] : []
}

/**
 * Nos Communs (17 décembre 2026) : « Fermer » devient « Clôturer le prêt », « Clôturer le don » ou
 * « Clôturer la vente » selon l'objet (pooling.booking.action_close_share, _gift, _sale).
 */
export function statusActionLabelContext(
  action: string,
  listingType?: string | null
): string {
  if (action !== 'close' || !listingType) {
    // Type inconnu ici : « Clôturer » tout court (pooling.booking.action_close).
    return action
  }
  const type =
    listingType === 'gift' || listingType === 'sale' ? listingType : 'share'
  return `close_${type}`
}

/** What the return dialog has to ask for: checklist items and consumables to count. */
export function returnDialogContent(
  booking: BookingStatusActionButtonBooking | null | undefined
) {
  const consumableLines = (booking?.bookingOptions?.edges ?? [])
    .map((edge) => edge?.node)
    .filter(
      (line): line is NonNullable<typeof line> =>
        line != null && Boolean(line.materialOption?.consumable)
    )
  const checklistEdges = booking?.currentOccurrence
    ? (booking.currentOccurrence.checklistItems?.edges ?? [])
    : (booking?.returnChecklistItems?.edges ?? [])
  const checklistItems = checklistEdges
    .map((edge) => edge?.node)
    .filter(Boolean) as NonNullable<
    NonNullable<(typeof checklistEdges)[0]>['node']
  >[]

  return { consumableLines, checklistItems }
}

type ChecklistNode = NonNullable<
  ReturnType<typeof returnDialogContent>['checklistItems'][number]
>

/** As the API counts it: validated by the lender, or given its text or file. */
export function isChecklistItemDone(item: ChecklistNode): boolean {
  if (item.validatedByOwner) {
    return true
  }
  switch (item.itemType) {
    case ChecklistItemType.Text:
      return (item.textValue ?? '').trim() !== ''
    case ChecklistItemType.File:
      return (item.files?.edges?.length ?? 0) > 0
    default:
      return false
  }
}

/** The pickup checklist of a booking, in order. */
export function pickUpChecklist(
  booking: BookingStatusActionButtonBooking | null | undefined
): ChecklistNode[] {
  return returnDialogContent(booking)
    .checklistItems.filter(
      (item) => item.checklistType === ChecklistType.Pickup
    )
    .sort((a, b) => a.position - b.position)
}
