import { useApolloClient } from '@apollo/client/react'
import { useCallback } from 'react'

import { useAuth } from '@/auth/useAuth'
import { SearchBatchLineMaterialDocument } from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'
import { getActiveBorrowerInsuranceDocument } from '@/utils/activeBorrowerInsurance'
import { isInsuranceCertificateValid } from '@/utils/insuranceCertificate'

import { type BatchBookingRequest, insuranceBlockers } from './batchBooking'
import type { BatchLineDetailsOf } from './batchLineDetails'

/**
 * The insurance guard of "Book the N at once" (COM-281): the names of the materials asking
 * for a certificate the borrower lacks; none when it is valid. A line the confirmation already
 * knows (`detailsOf`) is not asked again; the others come from the Apollo cache first.
 */
export const useInsuranceBlockers = () => {
  const client = useApolloClient()
  const auth = useAuth()
  const { contextIri, isCircle } = useContext()

  return useCallback(
    async (
      request: BatchBookingRequest,
      detailsOf: BatchLineDetailsOf
    ): Promise<string[]> => {
      const borrowerDoc = getActiveBorrowerInsuranceDocument(
        auth.user,
        contextIri,
        isCircle
      )
      if (isInsuranceCertificateValid(borrowerDoc)) {
        // A valid certificate: nothing to ask the materials.
        return []
      }
      const materials = await Promise.all(
        request.lines.map(async (line) => {
          const known = detailsOf.get(line.materialId)
          if (known) {
            return {
              name: known.name,
              requireValidInsurance: known.requireValidInsurance,
            }
          }
          try {
            const { data } = await client.query({
              query: SearchBatchLineMaterialDocument,
              variables: {
                id: generatePath(PoolingRoutes.IRI, { slug: line.slug }),
              },
              fetchPolicy: 'cache-first',
            })

            return {
              name: data?.material?.name ?? line.name,
              requireValidInsurance:
                data?.material?.requireValidInsurance === true,
            }
          } catch {
            // Unknown here: the API checks the insurance of each line anyway.
            return { name: line.name, requireValidInsurance: false }
          }
        })
      )

      return insuranceBlockers(materials, borrowerDoc)
    },
    [auth.user, client, contextIri, isCircle]
  )
}
