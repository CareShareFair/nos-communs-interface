import { Button, Dialog, Portal, Text, VStack } from '@chakra-ui/react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'

import { Link } from '@/routing'

type InsuranceRequiredBookingDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  uploadPath: string
}

export const InsuranceRequiredBookingDialog: React.FC<
  InsuranceRequiredBookingDialogProps
> = ({ open, onOpenChange, uploadPath }) => {
  const { t } = useTranslation()

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(details) => onOpenChange(details.open)}
      placement="center"
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>
                {t('pooling.booking.insuranceRequired.title')}
              </Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <VStack align="stretch" gap={4}>
                <Text>
                  {t('pooling.booking.insuranceRequired.description')}
                </Text>
                <Button colorPalette="brand" asChild>
                  <Link to={uploadPath} onClick={() => onOpenChange(false)}>
                    {t('pooling.booking.insuranceRequired.cta')}
                  </Link>
                </Button>
              </VStack>
            </Dialog.Body>
            <Dialog.Footer>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                {t('global:close')}
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
