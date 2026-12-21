import { useApolloClient, useMutation } from '@apollo/client/react'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import {
  ChangeDateDocument,
  DeleteMaterialBookingDocument,
  UnavailableMaterialBookingDocument,
} from '@/graphql/api/generated'

export const useCalendarOperations = () => {
  const client = useApolloClient()
  const [changeDate] = useMutation(ChangeDateDocument, {
    update() {
      refetchActiveApolloQueries(client)
    },
  })
  const [deleteUnavailable] = useMutation(DeleteMaterialBookingDocument, {
    update() {
      refetchActiveApolloQueries(client)
    },
  })
  const [unavailable] = useMutation(UnavailableMaterialBookingDocument, {
    update() {
      refetchActiveApolloQueries(client)
    },
  })

  return { changeDate, deleteUnavailable, unavailable }
}
