import { Button, Text, VStack } from '@chakra-ui/react'
import React, { memo } from 'react'
import { useTranslation } from 'react-i18next'

import {
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'

import type { useBookingUnitsOptions } from './useBookingUnitsOptions'

type BookingInstanceSwapDialogProps = Pick<
  ReturnType<typeof useBookingUnitsOptions>,
  | 'swapDialogData'
  | 'setSwapDialogData'
  | 'allMaterialInstances'
  | 'displayedInstances'
  | 'handleSwapOrAddInstance'
>

/** Picks the unit that replaces (or is added next to) a booked one. */
const BookingInstanceSwapDialogBase = ({
  swapDialogData,
  setSwapDialogData,
  allMaterialInstances,
  displayedInstances,
  handleSwapOrAddInstance,
}: BookingInstanceSwapDialogProps) => {
  const { t } = useTranslation()

  return (
    <DialogRoot
      open={swapDialogData !== null}
      onOpenChange={(details) => {
        if (!details.open) setSwapDialogData(null)
      }}
      placement="center"
    >
      <DialogContent maxW="400px">
        <DialogHeader>
          {swapDialogData?.mode === 'add'
            ? t('pooling.booking.instances.addDialog.title')
            : t('pooling.booking.instances.swapDialog.title')}
        </DialogHeader>
        <DialogBody>
          <VStack align="stretch" gap={3}>
            <Text fontSize="sm" color="fg.muted">
              {swapDialogData?.mode === 'add'
                ? t('pooling.booking.instances.addDialog.description')
                : t('pooling.booking.instances.swapDialog.description')}
            </Text>
            {(() => {
              const alternatives = allMaterialInstances.filter(
                (mi) => !displayedInstances.some((d) => d.id === mi.id)
              )
              if (alternatives.length === 0) {
                return (
                  <Text fontSize="sm" color="fg.subtle">
                    {t('pooling.booking.instances.swapDialog.noAlternatives')}
                  </Text>
                )
              }
              return alternatives.map((alt) => (
                <Button
                  key={alt.id}
                  variant="outline"
                  size="sm"
                  justifyContent="start"
                  onClick={() => handleSwapOrAddInstance(alt.id)}
                >
                  <Text fontSize="sm">
                    {alt.serialNumber ||
                      t('pooling.booking.instances.noSerialNumber')}
                  </Text>
                </Button>
              ))
            })()}
          </VStack>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => setSwapDialogData(null)}>
            {t('global:cancel')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}

export const BookingInstanceSwapDialog = memo(BookingInstanceSwapDialogBase)
