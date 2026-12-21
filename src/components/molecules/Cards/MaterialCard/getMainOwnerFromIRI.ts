import { client } from '@/apollo/main/client'
import {
  ShowMaterial_MainOwnerCircleDocument,
  ShowMaterial_MainOwnerCircleQuery,
  ShowMaterial_MainOwnerCircleQueryVariables,
  ShowMaterial_MainOwnerUserDocument,
  ShowMaterial_MainOwnerUserQuery,
  ShowMaterial_MainOwnerUserQueryVariables,
} from '@/graphql/api/generated'

export const getMainOwnerFromId = (id: string) => {
  if (id?.startsWith('/users/')) {
    return client
      .query<
        ShowMaterial_MainOwnerUserQuery,
        ShowMaterial_MainOwnerUserQueryVariables
      >({
        query: ShowMaterial_MainOwnerUserDocument,
        variables: { id },
      })
      .then((res) => {
        return res.data?.user
      })
  }
  if (id?.startsWith('/circles/')) {
    return client
      .query<
        ShowMaterial_MainOwnerCircleQuery,
        ShowMaterial_MainOwnerCircleQueryVariables
      >({
        query: ShowMaterial_MainOwnerCircleDocument,
        variables: { id },
      })
      .then((res) => {
        return res.data?.circle
      })
  }
  // Undefined rather than thrown, because an owner one may not see is a missing value and not
  // a broken page. The API answers null for a material whose owner is out of reach, the caller
  // passed `?? ''`, and the empty string matched neither branch — so a card with no owner took
  // down the whole booking summary with `id must starts with /users/ or /cirlces/`.
  //
  // A malformed IRI lands here too. It deserves the same answer: the three callers render a
  // card without an owner, which is what someone who cannot see the owner should get anyway.
  return Promise.resolve(undefined)
}
