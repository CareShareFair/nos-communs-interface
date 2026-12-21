/** A transition the header shows disabled, with the translation key of its reason. */
export type VariantBlockedAction = { action: string; reasonKey: string }

const OWNER_BLOCKABLE_STATUSES = ['pending', 'counter_proposal']

/**
 * The accept transitions the back's variant guard refuses while a combination
 * exceeds what is free (COM-247): the owner's confirm on a pending or
 * counter-proposed request, the borrower's accept on a counter-proposal.
 */
export function variantBlockedActions({
  isOwner,
  isBorrower,
  status,
  hasConflict,
}: {
  isOwner: boolean
  isBorrower: boolean
  status: string
  hasConflict: boolean
}): VariantBlockedAction[] {
  if (!hasConflict) return []
  const blocked: VariantBlockedAction[] = []
  if (isOwner && OWNER_BLOCKABLE_STATUSES.includes(status)) {
    blocked.push({
      action: 'confirm',
      reasonKey: 'pooling.booking.variants.conflict.acceptBlocked',
    })
  }
  if (isBorrower && status === 'counter_proposal') {
    blocked.push({
      action: 'accept',
      reasonKey: 'pooling.booking.variants.conflict.acceptBlockedBorrower',
    })
  }
  return blocked
}

/** "Rouge · L × 1 et Jaune · M × 3": the proposed lines, dropped ones left out. */
export function counterProposalLinesList(
  lines: { label: string; quantity: number }[],
  locale: string
): string {
  const items = lines
    .filter((line) => line.quantity > 0)
    .map((line) => `${line.label} × ${line.quantity}`)
  try {
    return new Intl.ListFormat(locale, {
      style: 'long',
      type: 'conjunction',
    }).format(items)
  } catch {
    // Invalid locale tag
    return items.join(', ')
  }
}
