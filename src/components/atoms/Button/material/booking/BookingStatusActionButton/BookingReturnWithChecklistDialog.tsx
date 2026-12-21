import { useMutation } from '@apollo/client/react'
import { Box, Stack, Text, VStack } from '@chakra-ui/react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuUndoDot } from 'react-icons/lu'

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
  ChecklistType,
  MaterialBookingDocument,
  ReturnMaterialBookingOccurrenceDocument,
  ReturnWithConsumablesMaterialBookingDocument,
} from '@/graphql/api/generated'

import {
  type ConsumableLine,
  ConsumablesQuantityList,
} from './ConsumablesQuantityList'
import { useChecklistItemActions } from './useChecklistItemActions'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  bookingId: string
  occurrenceId?: string
  checklistItems: ChecklistItem[]
  lines: ConsumableLine[]
  onCompleted?: () => void
}

export const BookingReturnWithChecklistDialog = ({
  open,
  onOpenChange,
  bookingId,
  occurrenceId,
  checklistItems,
  lines,
  onCompleted,
}: Props) => {
  const { t } = useTranslation()
  const checklistActions = useChecklistItemActions(bookingId)
  const [returnWithConsumables] = useMutation(
    ReturnWithConsumablesMaterialBookingDocument
  )
  const [returnOccurrence] = useMutation(
    ReturnMaterialBookingOccurrenceDocument
  )
  const [loading, setLoading] = useState(false)
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const m: Record<string, number> = {}
    for (const l of lines) {
      m[l.id] = l.quantity
    }
    return m
  })

  const returnItems = useMemo(
    () =>
      [...checklistItems]
        .filter(
          (item) =>
            (item.checklistType ?? ChecklistType.Return) ===
            ChecklistType.Return
        )
        .sort((a, b) => a.position - b.position),
    [checklistItems]
  )

  const handleConfirm = async () => {
    setLoading(true)
    try {
      const payload = lines.map((l) => ({
        materialBookingOptionId: l.id,
        quantityConsumed: quantities[l.id] ?? l.quantity,
      }))
      const consumablesJson =
        lines.length > 0 ? JSON.stringify(payload) : undefined
      if (occurrenceId) {
        await returnOccurrence({
          variables: { id: occurrenceId, consumablesJson },
          refetchQueries: [
            { query: MaterialBookingDocument, variables: { id: bookingId } },
          ],
        })
      } else {
        await returnWithConsumables({
          variables: {
            id: bookingId,
            consumablesJson,
          },
          refetchQueries: [
            { query: MaterialBookingDocument, variables: { id: bookingId } },
          ],
        })
      }
      onOpenChange(false)
      onCompleted?.()
    } catch {
      // error is handled by Apollo error link
    } finally {
      setLoading(false)
    }
  }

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
              bg="orange.100"
              color="orange.500"
              _dark={{ bg: 'orange.900', color: 'orange.300' }}
              mb={1}
            >
              <LuUndoDot size={20} />
            </Box>
            <Text fontWeight="bold" fontSize="lg">
              {t('pooling.booking.returnChecklist.confirmReturnTitle')}
            </Text>
            <Text fontSize="sm" color="fg.muted">
              {t('pooling.booking.returnChecklist.confirmReturnSubtitle')}
            </Text>
          </VStack>
        </DialogHeader>
        <DialogBody>
          <Stack gap={6}>
            {returnItems.length > 0 && (
              <Box>
                <Text fontWeight="semibold" fontSize="sm" mb={3}>
                  {t('pooling.booking.returnChecklist.title')}
                </Text>
                <Stack gap={3}>
                  {returnItems.map((item, index) => (
                    <ChecklistItemRow
                      key={item.id}
                      item={item as any}
                      index={index}
                      mode="persisted"
                      compact={true}
                      canCheck={true}
                      canValidate={true}
                      onToggle={() => checklistActions.toggleValidate(item)}
                      onSubmitText={(val) =>
                        checklistActions.submitText(item, val)
                      }
                      onUploadFile={(file) =>
                        checklistActions.uploadFile(item, file)
                      }
                      borderColorDefault="gray.200"
                    />
                  ))}
                </Stack>
              </Box>
            )}
            {lines.length > 0 && (
              <Box>
                <Text fontWeight="semibold" fontSize="sm" mb={3}>
                  {t('pooling.booking.consumables.title')}
                </Text>
                <ConsumablesQuantityList
                  lines={lines}
                  quantities={quantities}
                  onQuantityChange={(id, value) =>
                    setQuantities((q) => ({ ...q, [id]: value }))
                  }
                />
              </Box>
            )}
          </Stack>
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t('global:cancel')}
          </Button>
          <Button
            colorPalette="green"
            onClick={handleConfirm}
            loading={loading}
          >
            {t('pooling.booking.action', { context: 'return' })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
