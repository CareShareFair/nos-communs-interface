import { useMutation } from '@apollo/client/react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { client } from '@/apollo/main/client'
import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import {
  CircleMembershipsTable__ChangeStatusDocument,
  CircleMembershipsTable__CircleMembershipFragment,
} from '@/graphql/api/generated'

import { PrimaryButton } from '../../index'

export const AcceptInvitationButton = ({
  circleMembership: { id, circle },
}: {
  circleMembership: CircleMembershipsTable__CircleMembershipFragment
}) => {
  const { t } = useTranslation()
  const [changeStatus] = useMutation(
    CircleMembershipsTable__ChangeStatusDocument
  )

  return (
    <PrimaryButton
      onClick={() => {
        changeStatus({
          variables: {
            id,
            transition: 'acceptInvitation',
          },
          update: () => refetchActiveApolloQueries(client),
        })
        toast.success(
          t('communityMembership.toast.acceptInvitation', {
            name: circle.name,
          })
        )
      }}
    >
      {t('communities.my_communities.index.table.actions.acceptInvitation')}
    </PrimaryButton>
  )
}
