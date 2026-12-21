import { useMutation } from '@apollo/client/react'
import { Group } from '@chakra-ui/react'
import * as React from 'react'
import { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPowerOff, LuRefreshCw, LuSettings } from 'react-icons/lu'
import ReactMarkdown from 'react-markdown'
import { toast } from 'react-toastify'
import rehypeRaw from 'rehype-raw'

import { useAuth } from '@/auth/useAuth'
import { DangerButton } from '@/components/atoms/Button'
import { H3 } from '@/components/atoms/Heading'
import type { ThreeDotsMenuItem } from '@/components/atoms/Menu/ThreeDotsMenu'
import { ThreeDotsMenu } from '@/components/atoms/Menu/ThreeDotsMenu'
import { EmphasisText } from '@/components/atoms/Text/EmphasisText'
import { NetworkReactivateDialogContent } from '@/components/molecules/Networks/NetworkReactivateDialogContent'
import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  DialogBackdrop,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import {
  GetUserNetworksDocument,
  GetUserNetworksForContextMenuDocument,
  GetUserNetworksQueryVariables,
  NetworkMembershipsTable__DisableNetworkDocument,
  NetworkMembershipsTable__NetworkFragment,
  NetworkMembershipsTable__ReactivateNetworkDocument,
  NetworkPermissionType,
} from '@/graphql/api/generated'
import { GET_USER_NETWORKS_USER_MENU_VARIABLES } from '@/graphql/getUserNetworksUserMenuVariables'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate } from '@/routing'

const refetchQueriesMyNetworksAndUserMenu = (
  listVariables: GetUserNetworksQueryVariables
) => [
  {
    query: GetUserNetworksDocument,
    variables: { ...listVariables, disabled: false },
  },
  {
    query: GetUserNetworksDocument,
    variables: { ...listVariables, disabled: true },
  },
  {
    query: GetUserNetworksDocument,
    variables: GET_USER_NETWORKS_USER_MENU_VARIABLES,
  },
  {
    query: GetUserNetworksForContextMenuDocument,
    variables: GET_USER_NETWORKS_USER_MENU_VARIABLES,
  },
]

const isNetworkDisabled = (network: NetworkMembershipsTable__NetworkFragment) =>
  network.deletedAt != null

const canManageNetwork = (
  network: NetworkMembershipsTable__NetworkFragment,
  userId: string | undefined
): boolean => {
  if (!userId) return false

  const userMembership = network.currentUserMemberships?.edges?.find(
    (edge) => edge?.node?.user?.id === userId
  )?.node

  if (!userMembership) return false

  return (
    userMembership.permission === NetworkPermissionType.Administrator ||
    userMembership.permission === NetworkPermissionType.Owner
  )
}

type NetworkMyNetworksActionsMenuProps = {
  network: NetworkMembershipsTable__NetworkFragment
  variables: GetUserNetworksQueryVariables
  /** Wrap menu in Group (table cell); omit for card overlay */
  withGroup?: boolean
}

export const NetworkMyNetworksActionsMenu = ({
  network,
  variables,
  withGroup = true,
}: NetworkMyNetworksActionsMenuProps) => {
  const { t } = useTranslation()
  const auth = useAuth()
  const [disableNetwork] = useMutation(
    NetworkMembershipsTable__DisableNetworkDocument
  )
  const [reactivateNetwork] = useMutation(
    NetworkMembershipsTable__ReactivateNetworkDocument
  )
  const navigate = useNavigate()
  const [actionDialogOpen, setActionDialogOpen] = React.useState(false)
  const [networkToAction, setNetworkToAction] =
    React.useState<NetworkMembershipsTable__NetworkFragment | null>(null)
  const [isProcessing, setIsProcessing] = React.useState(false)

  const dialogContentBg = useColorModeValue('white', 'gray.900')

  const onDisableConfirm = async () => {
    if (!networkToAction) return

    setIsProcessing(true)
    try {
      await disableNetwork({
        variables: {
          id: networkToAction.id,
        },
        refetchQueries: refetchQueriesMyNetworksAndUserMenu(variables),
      })
      toast.success(t('toasts:networks.disable.success'))
      setActionDialogOpen(false)
      setNetworkToAction(null)
      // Defer navigation until the modal close transition/cleanup has run,
      // otherwise the router.push is silently cancelled (see ForkButton).
      setTimeout(() => {
        navigate(generatePath(NetworksRoutes.MyNetworks))
      }, 150)
    } catch {
      toast.error(t('toasts:networks.disable.error'))
    } finally {
      setIsProcessing(false)
    }
  }

  const onReactivateConfirm = async () => {
    if (!networkToAction) return

    setIsProcessing(true)
    try {
      await reactivateNetwork({
        variables: {
          id: networkToAction.id,
        },
        refetchQueries: refetchQueriesMyNetworksAndUserMenu(variables),
      })
      toast.success(t('toasts:networks.reactivate.success'))
      setActionDialogOpen(false)
      setNetworkToAction(null)
      // Defer navigation until the modal close transition/cleanup has run,
      // otherwise the router.push is silently cancelled (see ForkButton).
      setTimeout(() => {
        navigate(generatePath(NetworksRoutes.MyNetworks))
      }, 150)
    } catch {
      toast.error(t('toasts:networks.reactivate.error'))
    } finally {
      setIsProcessing(false)
    }
  }

  const isDisabled = isNetworkDisabled(network)
  const canManage = canManageNetwork(network, auth.user?.id)

  const handleMenuSelect = useCallback(
    (key: string) => {
      if (key === 'edit') {
        navigate(
          generatePath(NetworksRoutes.Edit, {
            slug: network.slug,
          })
        )
        return
      }
      if (key === 'disable' || key === 'reactivate') {
        setNetworkToAction(network)
        setActionDialogOpen(true)
      }
    },
    [network, navigate]
  )

  const buttons: ThreeDotsMenuItem[] = useMemo(() => {
    const items: ThreeDotsMenuItem[] = []
    if (!isDisabled) {
      items.push({
        key: 'edit',
        label: t('networks.my_networks.index.table.actions.edit'),
        icon: <LuSettings />,
      })
    }
    if (canManage) {
      if (isDisabled) {
        items.push({
          key: 'reactivate',
          label: t('networks.my_networks.index.table.actions.reactivate'),
          icon: <LuRefreshCw />,
        })
      } else {
        items.push({
          key: 'disable',
          label: t('networks.my_networks.index.table.actions.disable'),
          icon: <LuPowerOff />,
          destructive: true,
        })
      }
    }
    return items
  }, [canManage, isDisabled, t])

  const menu =
    buttons.length === 0 ? null : (
      <ThreeDotsMenu
        ariaLabel={t('networks.my_networks.index.table.actions.label')}
        buttons={buttons}
        onSelect={handleMenuSelect}
      />
    )

  return (
    <>
      {menu && (withGroup ? <Group>{menu}</Group> : menu)}
      <DialogRoot
        lazyMount
        open={actionDialogOpen}
        onOpenChange={({ open }) => {
          setActionDialogOpen(open)
          if (!open) setNetworkToAction(null)
        }}
        role="alertdialog"
        placement="center"
      >
        <DialogBackdrop />
        <DialogContent bg={dialogContentBg} zIndex={1600}>
          <DialogHeader>
            <H3>
              {networkToAction && isNetworkDisabled(networkToAction)
                ? t('networks.reactivate.modal.title')
                : t('networks.disable.modal.title')}
            </H3>
          </DialogHeader>
          <DialogCloseTrigger />
          <DialogBody>
            {networkToAction && isNetworkDisabled(networkToAction) ? (
              <NetworkReactivateDialogContent
                networkName={networkToAction.name ?? ''}
              />
            ) : (
              <>
                <EmphasisText color="red.400">
                  {t('networks.disable.modal.warning', {
                    networkName: networkToAction?.name,
                  })}
                </EmphasisText>
                <br />
                <br />
                <ReactMarkdown rehypePlugins={[rehypeRaw]}>
                  {t('networks.disable.modal.description')}
                </ReactMarkdown>
              </>
            )}
          </DialogBody>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setActionDialogOpen(false)
                setNetworkToAction(null)
              }}
              disabled={isProcessing}
            >
              {t('global:cancel')}
            </Button>
            <DangerButton
              onClick={
                networkToAction && isNetworkDisabled(networkToAction)
                  ? onReactivateConfirm
                  : onDisableConfirm
              }
              loading={isProcessing}
            >
              {networkToAction && isNetworkDisabled(networkToAction)
                ? t('networks.reactivate.modal.confirm')
                : t('networks.disable.modal.confirm')}
            </DangerButton>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </>
  )
}
