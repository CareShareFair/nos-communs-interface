import { Box, HStack, Text } from '@chakra-ui/react'

import { LabelDownloadSplitButton } from './LabelDownloadSplitButton'
import { LabelPreview } from './LabelPreview'
import type { LabelFormat, LabelSpec } from './labelTypes'

type MaterialUnitLabelRowProps = {
  spec: LabelSpec
  busy: boolean
  onDownload: (format: LabelFormat) => void
}

/**
 * One unit row in the labels dialog: mini preview, name, the label's subtitle
 * (variant first, so units of one material tell apart), ref, download.
 */
export const MaterialUnitLabelRow = ({
  spec,
  busy,
  onDownload,
}: MaterialUnitLabelRowProps) => (
  <HStack
    gap={3}
    py={2}
    borderTopWidth="1px"
    borderColor="border.muted"
    _first={{ borderTopWidth: 0 }}
  >
    <Box w="88px" flexShrink={0}>
      <LabelPreview spec={spec} />
    </Box>
    <Box flex={1} minW={0}>
      <Text fontWeight="semibold" fontSize="sm" truncate>
        {spec.title}
      </Text>
      {spec.subtitle && (
        <Text fontSize="xs" color="fg.muted" truncate>
          {spec.subtitle}
        </Text>
      )}
      <Text fontFamily="mono" fontSize="xs" color="fg.muted" truncate>
        {spec.monoRef}
      </Text>
    </Box>
    <LabelDownloadSplitButton size="xs" busy={busy} onDownload={onDownload} />
  </HStack>
)
