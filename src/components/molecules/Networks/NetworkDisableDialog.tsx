import { useMutation } from '@apollo/client/react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import ReactMarkdown from 'react-markdown'
import { toast } from 'react-toastify'
import rehypeRaw from 'rehype-raw'

import { DangerButton } from '@/components/atoms/Button'
import { H3 } from '@/components/atoms/Heading'
import { EmphasisText } from '@/components/atoms/Text/EmphasisText'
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
  NetworkMembershipsTable__DisableNetworkDocument,
} from '@/graphql/api/generated'
import { GET_USER_NETWORKS_USER_MENU_VARIABLES } from '@/graphql/getUserNetworksUserMenuVariables'

export type NetworkDisableDialogProps = {
  /** Network IRI (e.g. `/networks/my-network`). */
  networkId: string
  networkName: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Called after a successful disable, once the dialog has closed. */
  onDisabled?: () => void
}

/**
 * Confirmation dialog wrapping the `disableNetwork` mutation. Server-side
 * filtered network lists (disabled true/false) cannot be patched locally, so
 * the cached `myNetworks` lists are evicted and refetched on next mount.
 */
export const NetworkDisableDialog = ({
  networkId,
  networkName,
  open,
  onOpenChange,
  onDisabled,
}: NetworkDisableDialogProps) => {
  const { t } = useTranslation()
  const [disableNetwork] = useMutation(
    NetworkMembershipsTable__DisableNetworkDocument
  )
  const [isProcessing, setIsProcessing] = React.useState(false)
  const dialogContentBg = useColorModeValue('white', 'gray.900')

  const onConfirm = async () => {
    setIsProcessing(true)
    try {
      await disableNetwork({
        variables: { id: networkId },
        refetchQueries: [
          {
            query: GetUserNetworksDocument,
            variables: GET_USER_NETWORKS_USER_MENU_VARIABLES,
          },
          {
            query: GetUserNetworksForContextMenuDocument,
            variables: GET_USER_NETWORKS_USER_MENU_VARIABLES,
          },
        ],
        update: (cache) => {
          cache.evict({ fieldName: 'myNetworks' })
          cache.gc()
        },
      })
      toast.success(t('toasts:networks.disable.success'))
      onOpenChange(false)
      // Defer navigation until the modal close transition/cleanup has run,
      // otherwise the router.push is silently cancelled (see ForkButton).
      setTimeout(() => {
        onDisabled?.()
      }, 150)
    } catch {
      toast.error(t('toasts:networks.disable.error'))
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <DialogRoot
      lazyMount
      open={open}
      onOpenChange={({ open: nextOpen }) => onOpenChange(nextOpen)}
      role="alertdialog"
      placement="center"
    >
      <DialogBackdrop />
      <DialogContent bg={dialogContentBg} zIndex={1600}>
        <DialogHeader>
          <H3>{t('networks.disable.modal.title')}</H3>
        </DialogHeader>
        <DialogCloseTrigger />
        <DialogBody>
          <EmphasisText color="red.400">
            {t('networks.disable.modal.warning', { networkName })}
          </EmphasisText>
          <br />
          <br />
          <ReactMarkdown rehypePlugins={[rehypeRaw]}>
            {t('networks.disable.modal.description')}
          </ReactMarkdown>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isProcessing}
          >
            {t('global:cancel')}
          </Button>
          <DangerButton onClick={onConfirm} loading={isProcessing}>
            {t('networks.disable.modal.confirm')}
          </DangerButton>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
