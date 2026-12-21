/** Represents the selected borrower for an owner-delegated booking. */
export type BorrowerSelection =
  | { type: 'self' }
  | { type: 'user'; userIri: string; label: string; avatarUrl?: string | null }
  | {
      type: 'circle'
      circleIri: string
      label: string
      logoUrl?: string | null
    }

/** Returns the IRI values to pass to the estimate mutation. */
export function borrowerSelectionToMutationVars(selection: BorrowerSelection): {
  borrowerUserIri?: string
  borrowerCircleIri?: string
} {
  switch (selection.type) {
    case 'self':
      return {}
    case 'user':
      return { borrowerUserIri: selection.userIri }
    case 'circle':
      return { borrowerCircleIri: selection.circleIri }
  }
}
