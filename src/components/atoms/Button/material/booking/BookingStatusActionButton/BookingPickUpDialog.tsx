import { Box, Stack, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuPackageCheck } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import {
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import {
  type ChecklistItem,
  ChecklistItemRow,
} from '@/components/views/pooling/my/booking/BookingReturnChecklist/ChecklistItemRow'

import {
  isChecklistItemDone,
  type pickUpChecklist,
} from './bookingStatusActionUtils'
import { useChecklistItemActions } from './useChecklistItemActions'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  bookingId: string
  items: ReturnType<typeof pickUpChecklist>
  loading: boolean
  onConfirm: () => void
}

/**
 * The pickup checklist, gone through with the borrower before the material leaves: the handover
 * waits for its required items, as the API does.
 */
export const BookingPickUpDialog = ({
  open,
  onOpenChange,
  bookingId,
  items,
  loading,
  onConfirm,
}: Props) => {
  const { t } = useTranslation()
  const checklistActions = useChecklistItemActions(bookingId)
  const missing = items.filter(
    (item) => item.required && !isChecklistItemDone(item)
  ).length

  return (
    <DialogRoot
      lazyMount
      open={open}
      onOpenChange={(e: { open: boolean }) => onOpenChange(e.open)}
      placement="center"
      role="dialog"
    >
      <DialogContent>
        <DialogHeader>
          <VStack align="start" gap={1}>
            <Box
              display="inline-flex"
              alignItems="center"
              justifyContent="center"
              w={9}
              h={9}
              borderRadius="lg"
              bg="green.100"
              color="green.600"
              _dark={{ bg: 'green.900', color: 'green.300' }}
              mb={1}
            >
              <LuPackageCheck size={20} />
            </Box>
            <Text fontWeight="bold" fontSize="lg">
              {t('pooling.booking.pickUp.dialogTitle')}
            </Text>
            <Text fontSize="sm" color="fg.muted">
              {t('pooling.booking.pickUp.dialogSubtitle')}
            </Text>
          </VStack>
        </DialogHeader>
        <DialogBody>
          <Text fontWeight="semibold" fontSize="sm" mb={3}>
            {t('pooling.booking.checklist.pickup.title')}
          </Text>
          <Stack gap={3}>
            {items.map((item, index) => (
              <ChecklistItemRow
                key={item.id}
                item={item as unknown as ChecklistItem}
                index={index}
                mode="persisted"
                compact={true}
                // The borrower gives texts and files; the lender validates each item.
                canCheck={false}
                canValidate={true}
                onToggle={() =>
                  checklistActions.toggleValidate(item as ChecklistItem)
                }
                borderColorDefault="gray.200"
              />
            ))}
          </Stack>
          {missing > 0 ? (
            <Text mt={4} fontSize="sm" color="fg.muted" aria-live="polite">
              {t('pooling.booking.pickUp.requiredLeft', { count: missing })}
            </Text>
          ) : null}
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t('global:cancel')}
          </Button>
          <Button
            colorPalette="green"
            onClick={onConfirm}
            loading={loading}
            disabled={missing > 0}
          >
            {t('pooling.booking.action_pick_up')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
