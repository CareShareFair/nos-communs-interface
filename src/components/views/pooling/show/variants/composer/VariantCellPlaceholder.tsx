import { Box, Text, VisuallyHidden } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

const HATCH =
  'repeating-linear-gradient(45deg, var(--chakra-colors-bg-muted) 0 6px, var(--chakra-colors-bg-subtle) 6px 12px)'

const chrome = {
  missing: {
    bg: 'transparent',
    borderColor: 'transparent',
    color: 'fg.subtle',
  },
  soldOut: { bgImage: HATCH, borderColor: 'border.muted', color: 'fg.subtle' },
} as const

/**
 * A combination of the variant grid that cannot be picked (COM-247): it
 * does not exist (an empty slot) or has no free unit (hatched, "complet").
 */
export function VariantCellPlaceholder({
  state,
  label,
}: {
  state: 'missing' | 'soldOut'
  label: string
}) {
  const { t } = useTranslation()
  return (
    <Box
      w="full"
      minW={0}
      minH="16"
      display="flex"
      alignItems="center"
      justifyContent="center"
      px="1"
      borderRadius="md"
      borderWidth="1px"
      borderStyle="solid"
      {...chrome[state]}
      data-state={state}
    >
      {state === 'missing' ? (
        // Nothing to show: the owner never offers this combination.
        <VisuallyHidden>
          {label}, {t('pooling.show.variants.cellMissing')}
        </VisuallyHidden>
      ) : (
        <Text
          fontSize="2xs"
          lineHeight="1.2"
          textAlign="center"
          overflowWrap="anywhere"
        >
          <VisuallyHidden>{label}, </VisuallyHidden>
          {t('pooling.show.variants.cellSoldOut')}
        </Text>
      )}
    </Box>
  )
}
