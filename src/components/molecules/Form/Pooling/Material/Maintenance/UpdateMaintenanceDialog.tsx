import { ButtonGroup } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { FaChevronDown } from 'react-icons/fa'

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
import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/menu'
import { useDialog } from '@/hooks/useDialog'

import {
  type MaintenanceFormDefaultValues,
  UpdateMaintenanceMaterialMutationForm,
} from './UpdateMaintenanceMaterialMutationForm'

export type MaintenanceSecondaryAction = {
  key: string
  label: string
  icon?: ReactNode
  onClick: () => void
}

type UpdateMaintenanceDialogProps = {
  instanceId: string
  defaultValues?: MaintenanceFormDefaultValues
  /** One-click updates offered behind the button's chevron (split button). */
  secondaryActions?: MaintenanceSecondaryAction[]
  secondaryActionsBusy?: boolean
}

export const UpdateMaintenanceDialog = ({
  instanceId,
  defaultValues,
  secondaryActions = [],
  secondaryActionsBusy,
}: UpdateMaintenanceDialogProps) => {
  const { t } = useTranslation()
  const bgColor = useColorModeValue('white', 'gray.800')
  const { isOpen, openDialog, closeDialog } = useDialog()
  const onOpenChange = (e: { open: boolean }) => {
    if (e.open) {
      openDialog()
    } else {
      closeDialog()
    }
  }

  return (
    <DialogRoot lazyMount open={isOpen} onOpenChange={onOpenChange}>
      {secondaryActions.length > 0 ? (
        <ButtonGroup attached w="100%">
          <DialogTrigger asChild>
            <Button flex="1">{t('pooling.logBook.update')}</Button>
          </DialogTrigger>
          <MenuRoot positioning={{ placement: 'bottom-end' }}>
            <MenuTrigger asChild>
              <Button
                roundedLeft="none"
                borderLeftWidth="1px"
                borderLeftColor="blackAlpha.200"
                loading={secondaryActionsBusy}
                aria-label={t('pooling.logBook.moreActions')}
              >
                <FaChevronDown />
              </Button>
            </MenuTrigger>
            <MenuContent>
              {secondaryActions.map((action) => (
                <MenuItem
                  key={action.key}
                  value={action.key}
                  onClick={action.onClick}
                >
                  {action.icon}
                  {action.label}
                </MenuItem>
              ))}
            </MenuContent>
          </MenuRoot>
        </ButtonGroup>
      ) : (
        <DialogTrigger asChild>
          <Button w="100%">{t('pooling.logBook.update')}</Button>
        </DialogTrigger>
      )}
      <DialogContent bg={bgColor}>
        <DialogHeader>
          <DialogTitle>{t('pooling.logBook.form.title')}</DialogTitle>
        </DialogHeader>
        <DialogCloseTrigger />
        <DialogBody>
          <UpdateMaintenanceMaterialMutationForm
            instanceId={instanceId}
            defaultValues={defaultValues}
            onSuccess={() => {
              closeDialog()
            }}
          />
        </DialogBody>
      </DialogContent>
    </DialogRoot>
  )
}
