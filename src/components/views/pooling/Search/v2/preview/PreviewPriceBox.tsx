import { HStack, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

type Props = {
  /** Name of the circle searched for, null when searching for myself. */
  forCircleName: string | null
  /** Formatted best price, null when the material has none for this context. */
  priceLabel: string | null
}

/**
 * The price that applies to "for whom" of the search: the API computed `bestPriceForUser`
 * with the search's context header, so it is the circle's rate when searching for a circle.
 */
export const PreviewPriceBox = ({ forCircleName, priceLabel }: Props) => {
  const { t } = useTranslation()

  return (
    <Stack gap={1} bg="brand.subtle" color="fg" rounded="2xl" px={4} py={3.5}>
      <HStack justify="space-between" align="baseline" gap={3}>
        <Text fontWeight="bold" textStyle="sm">
          {forCircleName
            ? t('pooling.search.v2.preview.price.forCircle', {
                name: forCircleName,
              })
            : t('pooling.search.v2.preview.price.forMe')}
        </Text>
        <Text
          fontFamily="heading"
          fontWeight="extrabold"
          textStyle="xl"
          whiteSpace="nowrap"
        >
          {priceLabel ?? t('pooling.search.v2.preview.price.onRequest')}
        </Text>
      </HStack>
      <Text textStyle="xs" color="fg.muted">
        {t('pooling.search.v2.preview.price.note')}
      </Text>
    </Stack>
  )
}
