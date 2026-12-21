import { Box, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { LabelDownloadSplitButton } from './LabelDownloadSplitButton'
import { LabelPreview } from './LabelPreview'
import type { LabelFormat, LabelSpec } from './labelTypes'

type Props = {
  spec: LabelSpec
  busy: boolean
  onDownload: (format: LabelFormat) => void
}

/** Label for the managers: its QR opens the log book with the quick actions. */
export const ManagementLabelColumn = ({ spec, busy, onDownload }: Props) => {
  const { t } = useTranslation()

  return (
    <VStack align="stretch" gap={4}>
      <Box>
        <Text
          fontSize="xs"
          fontWeight="bold"
          textTransform="uppercase"
          letterSpacing="wider"
          color="fg.muted"
        >
          {t('pooling.labels.management.column')}
        </Text>
        <Text fontSize="sm" color="fg.muted">
          {t('pooling.labels.management.hint')}
        </Text>
      </Box>
      <LabelPreview spec={spec} maxW="320px" />
      <Box>
        <LabelDownloadSplitButton busy={busy} onDownload={onDownload} />
      </Box>
    </VStack>
  )
}
