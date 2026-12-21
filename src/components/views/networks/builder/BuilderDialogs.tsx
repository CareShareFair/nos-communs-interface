import { useTranslation } from 'react-i18next'

import { NewCircleWizard } from '@/components/molecules/Form/Circles/CircleForm/newCircle/NewCircleWizard'
import { NetworkCommunitiesManager } from '@/components/molecules/Form/Networks/NetworkCommunitiesManager'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogRoot,
} from '@/components/ui/dialog'
import {
  DrawerBackdrop,
  DrawerBody,
  DrawerCloseTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerRoot,
  DrawerTitle,
} from '@/components/ui/drawer'

type OtherCommunityDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  networkIri: string
  onCreated: () => Promise<unknown> | void
}

/** « Other… » segment: the full creation wizard (free type, place, logo) inside the network. */
export const OtherCommunityDialog = ({
  open,
  onOpenChange,
  networkIri,
  onCreated,
}: OtherCommunityDialogProps) => {
  const { t } = useTranslation()
  return (
    <DialogRoot
      lazyMount
      open={open}
      onOpenChange={(details) => onOpenChange(details.open)}
      placement="center"
    >
      <DialogContent minWidth={{ md: '3xl' }} maxWidth="6xl">
        <DialogCloseTrigger />
        <DialogBody>
          <NewCircleWizard
            title={t('networks.show.builder.otherDialogTitle')}
            networkIris={[networkIri]}
            onSuccess={async () => {
              onOpenChange(false)
              await onCreated()
            }}
          />
        </DialogBody>
      </DialogContent>
    </DialogRoot>
  )
}

type AttachCommunitiesDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  networkSlug: string
  onCommunitiesUpdated: () => Promise<unknown> | void
  managementDisabled?: boolean
}

/** Attach communities that already exist, with the regular network communities form. */
export const AttachCommunitiesDrawer = ({
  open,
  onOpenChange,
  networkSlug,
  onCommunitiesUpdated,
  managementDisabled,
}: AttachCommunitiesDrawerProps) => {
  const { t } = useTranslation()
  return (
    <DrawerRoot
      lazyMount
      open={open}
      onOpenChange={(details) => onOpenChange(details.open)}
      size="md"
    >
      <DrawerBackdrop />
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>
            {t('networks.show.builder.attachDrawerTitle')}
          </DrawerTitle>
        </DrawerHeader>
        <DrawerCloseTrigger />
        <DrawerBody>
          <NetworkCommunitiesManager
            networkSlug={networkSlug}
            layout="form"
            onCommunitiesUpdated={onCommunitiesUpdated}
            managementDisabled={managementDisabled}
          />
        </DrawerBody>
      </DrawerContent>
    </DrawerRoot>
  )
}
