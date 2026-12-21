import { Center, Spinner } from '@chakra-ui/react'
import dynamic from 'next/dynamic'
import { useTranslation } from 'react-i18next'
import { LuQrCode } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogHeader,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { useDialog } from '@/hooks/useDialog'

import type { LabelInstance } from './MaterialLabelsDialogBody'

// Lazy-loaded so the label template (embedded logo markup) stays out of the route chunk
const MaterialLabelsDialogBody = dynamic(
  () =>
    import('./MaterialLabelsDialogBody').then((m) => ({
      default: m.MaterialLabelsDialogBody,
    })),
  {
    ssr: false,
    loading: () => (
      <Center py={10}>
        <Spinner />
      </Center>
    ),
  }
)

type MaterialLabelsDialogProps = {
  materialSlug: string
  materialName?: string | null
  instances: LabelInstance[]
  /** Show the per-unit labels column (individually-managed instances). */
  showUnits: boolean
  /** Controlled mode: when provided, no built-in trigger button is rendered. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Show a spinner instead of the body (data still being fetched). */
  loading?: boolean
}

/**
 * "Télécharger les étiquettes" dialog: the material label (QR to the public
 * listing) and, for individually-managed materials, one label per unit (QR to
 * the unit's log book). Renders its own trigger button unless `open` is
 * provided (controlled mode, e.g. opened from a menu item).
 */
export const MaterialLabelsDialog = ({
  materialSlug,
  materialName,
  instances,
  showUnits,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  loading,
}: MaterialLabelsDialogProps) => {
  const { t } = useTranslation()
  const bgColor = useColorModeValue('white', 'gray.800')
  const { isOpen, openDialog, closeDialog } = useDialog()

  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : isOpen
  const onOpenChange = (e: { open: boolean }) => {
    if (isControlled) {
      controlledOnOpenChange?.(e.open)
    } else if (e.open) {
      openDialog()
    } else {
      closeDialog()
    }
  }

  return (
    <DialogRoot
      lazyMount
      open={open}
      onOpenChange={onOpenChange}
      size={showUnits ? 'xl' : 'sm'}
    >
      {!isControlled && (
        <DialogTrigger asChild>
          <Button variant="outline" w="100%">
            <LuQrCode />
            {t('pooling.labels.openDialog.material', {
              count: showUnits ? 2 : 1,
            })}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent bg={bgColor}>
        <DialogHeader>
          <DialogTitle>
            {t('pooling.labels.dialog.materialTitle', {
              // Units mode lists unit labels; otherwise the management label
              // comes with the material one as soon as there is a unit.
              count: showUnits || instances.length > 0 ? 2 : 1,
            })}
          </DialogTitle>
        </DialogHeader>
        <DialogCloseTrigger />
        <DialogBody pb={6}>
          {loading ? (
            <Center py={10}>
              <Spinner />
            </Center>
          ) : (
            <MaterialLabelsDialogBody
              materialSlug={materialSlug}
              materialName={materialName}
              instances={instances}
              showUnits={showUnits}
            />
          )}
        </DialogBody>
      </DialogContent>
    </DialogRoot>
  )
}
