import { useMutation } from '@apollo/client/react'
import { HStack, Input, Text, VStack } from '@chakra-ui/react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { Button } from '@/components/ui/button'
import {
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import {
  MaterialBookingDocument,
  ReturnMaterialBookingOccurrenceDocument,
  ReturnWithConsumablesMaterialBookingDocument,
} from '@/graphql/api/generated'
import { materialOptionDisplayTitle } from '@/utils/materialOptionDisplay'

type Line = {
  id: string
  quantity: number
  materialOption?: {
    __typename?: string
    title?: string | null
    linkedMaterial?: { name?: string | null } | null
  } | null
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  bookingId: string
  occurrenceId?: string
  lines: Line[]
  onCompleted?: () => void
}

export const BookingConsumableReturnDialog = ({
  open,
  onOpenChange,
  bookingId,
  occurrenceId,
  lines,
  onCompleted,
}: Props) => {
  const { t } = useTranslation()
  const initial = useMemo(() => {
    const m: Record<string, number> = {}
    for (const l of lines) {
      m[l.id] = l.quantity
    }
    return m
  }, [lines])

  const [consumed, setConsumed] = useState<Record<string, number>>(initial)

  useEffect(() => {
    if (open) {
      setConsumed(initial)
    }
  }, [open, initial])

  const mutationOptions = {
    onCompleted: () => {
      toast.success(t('pooling.booking.returnConsumables.success'))
      onCompleted?.()
      onOpenChange(false)
    },
    onError: () => {
      toast.error(t('pooling.booking.returnConsumables.error'))
    },
    refetchQueries: [
      { query: MaterialBookingDocument, variables: { id: bookingId } },
    ],
  }
  const [runReturn, { loading: bookingLoading }] = useMutation(
    ReturnWithConsumablesMaterialBookingDocument,
    mutationOptions
  )
  const [runReturnOccurrence, { loading: occurrenceLoading }] = useMutation(
    ReturnMaterialBookingOccurrenceDocument,
    mutationOptions
  )
  const loading = bookingLoading || occurrenceLoading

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
          <Text fontWeight="bold">
            {t('pooling.booking.returnConsumables.title')}
          </Text>
        </DialogHeader>
        <DialogBody>
          <VStack align="stretch" gap={3}>
            {lines.map((l) => (
              <HStack key={l.id} justify="space-between">
                <Text fontSize="sm">
                  {l.materialOption
                    ? materialOptionDisplayTitle(l.materialOption)
                    : l.id}
                </Text>
                <Input
                  type="number"
                  size="sm"
                  width="100px"
                  min={0}
                  max={l.quantity}
                  value={consumed[l.id] ?? 0}
                  onChange={(e) => {
                    const v = Math.max(
                      0,
                      Math.min(
                        l.quantity,
                        Number.parseInt(e.target.value, 10) || 0
                      )
                    )
                    setConsumed((p) => ({ ...p, [l.id]: v }))
                  }}
                />
              </HStack>
            ))}
          </VStack>
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t('global:cancel')}
          </Button>
          <Button
            colorPalette="green"
            loading={loading}
            onClick={() => {
              const payload = lines.map((l) => ({
                materialBookingOptionId: l.id,
                quantityConsumed: consumed[l.id] ?? l.quantity,
              }))
              if (occurrenceId) {
                void runReturnOccurrence({
                  variables: {
                    id: occurrenceId,
                    consumablesJson: JSON.stringify(payload),
                  },
                })
              } else {
                void runReturn({
                  variables: {
                    id: bookingId,
                    consumablesJson: JSON.stringify(payload),
                  },
                })
              }
            }}
          >
            {t('pooling.booking.action_return')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
