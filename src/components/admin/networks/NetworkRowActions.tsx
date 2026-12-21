import { useMutation } from '@apollo/client/react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuBookmark,
  LuBookmarkMinus,
  LuCopy,
  LuEye,
  LuHouse,
  LuPencil,
  LuUsers,
} from 'react-icons/lu'
import { toast } from 'react-toastify'

import { ThreeDotsMenu } from '@/components/atoms/Menu/ThreeDotsMenu'
import { isForbiddenApolloError } from '@/components/views/admin/networks/networkAdmin.utils'
import { AdminNetworksList_SetTemplateDocument } from '@/graphql/api/generated'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate } from '@/routing'

import type { AdminNetworkListRow } from './adminNetworkListRow'
import { networkCommunitiesHref, networkMembersHref } from './networkLinks'

/** « Marquer comme modèle » / « Retirer le statut modèle », with the former list's messages. */
export function useSetNetworkTemplate(onDone: () => void) {
  const { t } = useTranslation()
  const [update] = useMutation(AdminNetworksList_SetTemplateDocument)
  return useCallback(
    async (row: Pick<AdminNetworkListRow, 'id'>, isTemplate: boolean) => {
      try {
        await update({ variables: { input: { id: row.id, isTemplate } } })
        toast.success(t('admin:networks.actions.markAsTemplateSuccess'))
        onDone()
      } catch (error) {
        toast.error(
          t(
            isForbiddenApolloError(error)
              ? 'admin:networks.forbidden'
              : 'admin:networks.actions.markAsTemplateError'
          )
        )
      }
    },
    [update, t, onDone]
  )
}

/**
 * The actions of a network row: the former list's (« Voir la fiche », « Modifier », the template
 * ones) and the network's communities and members as lists of their own.
 */
export function NetworkRowActions({
  network,
  onSetTemplate,
  onClone,
}: {
  network: AdminNetworkListRow
  onSetTemplate: (row: AdminNetworkListRow, isTemplate: boolean) => void
  onClone: (row: AdminNetworkListRow) => void
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const slug = network.slug

  return (
    <ThreeDotsMenu
      ariaLabel={t('admin:networks.table.actionsAriaLabel', {
        name: network.name,
      })}
      buttons={[
        {
          key: 'view',
          label: t('admin:networks.actions.viewDetail'),
          icon: <LuEye />,
        },
        { key: 'edit', label: t('admin:actions.edit'), icon: <LuPencil /> },
        {
          key: 'communities',
          label: t('admin:list.networks.actions.communities'),
          icon: <LuHouse />,
        },
        {
          key: 'members',
          label: t('admin:list.networks.actions.members'),
          icon: <LuUsers />,
        },
        network.isTemplate
          ? {
              key: 'unmarkTemplate',
              label: t('admin:networks.actions.unmarkAsTemplate'),
              icon: <LuBookmarkMinus />,
            }
          : {
              key: 'markTemplate',
              label: t('admin:networks.actions.markAsTemplate'),
              icon: <LuBookmark />,
            },
        ...(network.isTemplate
          ? [
              {
                key: 'cloneTemplate',
                label: t('admin:networks.actions.cloneFromTemplate'),
                icon: <LuCopy />,
              },
            ]
          : []),
      ]}
      onSelect={(key) => {
        if (key === 'view')
          navigate(generatePath(AdminRoutes.NetworkDetail, { slug }))
        else if (key === 'edit')
          navigate(generatePath(AdminRoutes.NetworkEdit, { slug }))
        else if (key === 'communities') navigate(networkCommunitiesHref(slug))
        else if (key === 'members') navigate(networkMembersHref(slug))
        else if (key === 'markTemplate') onSetTemplate(network, true)
        else if (key === 'unmarkTemplate') onSetTemplate(network, false)
        else if (key === 'cloneTemplate') onClone(network)
      }}
    />
  )
}
