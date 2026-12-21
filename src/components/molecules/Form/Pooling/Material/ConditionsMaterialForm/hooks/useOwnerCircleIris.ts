import { useMemo } from 'react'

import { collectOwnerCircleIris } from '@/utils/materialOwnerCircleIris'

export interface UseOwnerCircleIrisProps {
  /** Live form value: the user may have just changed the main owner. */
  formMainOwnership?: string
  /** Live form value: co-ownership IRIs. */
  formOwnerships?: string[]
  /** Persisted main owner, kept in scope until the form is saved. */
  materialMainOwnershipIri?: string | null
  /** Persisted co-owners, kept in scope until the form is saved. */
  materialOwnerships?: Array<{ ownerIRI?: string | null } | null> | null
}

/**
 * Owner circle IRIs merged from the form values and the persisted material, as a
 * stable sorted array: the sharing panel query variables and its "owners are
 * always selected" safeguard depend on this array identity.
 */
export const useOwnerCircleIris = ({
  formMainOwnership,
  formOwnerships,
  materialMainOwnershipIri,
  materialOwnerships,
}: UseOwnerCircleIrisProps): string[] =>
  useMemo(() => {
    const iris = new Set(
      collectOwnerCircleIris(formMainOwnership, formOwnerships)
    )

    collectOwnerCircleIris(
      materialMainOwnershipIri ?? undefined,
      materialOwnerships
        ?.map((ownership) => ownership?.ownerIRI)
        .filter((iri): iri is string => Boolean(iri))
    ).forEach((iri) => iris.add(iri))

    return Array.from(iris).sort()
  }, [
    formMainOwnership,
    formOwnerships,
    materialMainOwnershipIri,
    materialOwnerships,
  ])
