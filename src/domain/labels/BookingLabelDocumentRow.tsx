import { Flex, HStack, Text, VStack } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuQrCode } from 'react-icons/lu'

import { LabelDownloadSplitButton } from './LabelDownloadSplitButton'
import {
  type LabelBooking,
  buildBookingLabelSpec,
} from './bookingLabelSpecUtils'
import { useLabelDownload } from './useLabelDownload'

type BookingLabelDocumentRowProps = {
  booking: LabelBooking
  counterpartName: string
  locale: string
}

/**
 * Document-list row for the booking's printable QR label: same shape as the
 * contract and insurance rows, with a PDF/SVG/PNG download split button.
 */
export const BookingLabelDocumentRow = ({
  booking,
  counterpartName,
  locale,
}: BookingLabelDocumentRowProps) => {
  const { t } = useTranslation()
  const { busy, download } = useLabelDownload()

  const spec = useMemo(
    () => buildBookingLabelSpec(booking, counterpartName, locale, t),
    [booking, counterpartName, locale, t]
  )

  return (
    <HStack
      justify="space-between"
      align="center"
      p={4}
      borderWidth="1px"
      borderColor="border.muted"
      borderRadius="2xl"
      bg="bg.panel"
      wrap="wrap"
    >
      <HStack gap={4}>
        <Flex
          w={10}
          h={10}
          borderRadius="xl"
          bg="teal.500/20"
          color="teal.500"
          _light={{ bg: 'teal.50', color: 'teal.600' }}
          align="center"
          justify="center"
          flexShrink={0}
        >
          <LuQrCode size={16} />
        </Flex>
        <VStack align="start" gap={0}>
          <Text fontWeight="semibold" fontSize="md">
            {t('pooling.labels.bookingDocument.title')}
          </Text>
          <Text fontSize="sm" color="fg.muted">
            {t('pooling.labels.bookingDocument.hint')}
          </Text>
        </VStack>
      </HStack>
      <LabelDownloadSplitButton
        size="sm"
        busy={busy}
        onDownload={(format) =>
          download(spec, format, t('pooling.labels.artifact.booking'))
        }
      />
    </HStack>
  )
}
