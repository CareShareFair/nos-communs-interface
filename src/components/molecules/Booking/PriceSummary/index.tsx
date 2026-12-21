import { Box, HStack, Spinner, Text, VStack } from '@chakra-ui/react'
import { moneyFormat } from '@utils/money'
import { useTranslation } from 'react-i18next'
import { LuChevronDown, LuChevronUp, LuGift, LuReceipt } from 'react-icons/lu'

export interface PriceSummaryProps {
  totalPriceInEuros: number
  /** Total before last decrease (owner counter-offer), shown struck-through when above current total. */
  counterProposalPreviousPriceInEuros?: number | null
  loading?: boolean
  expanded: boolean
  onToggle: () => void
  hasEstimate?: boolean
}

export const PriceSummary = ({
  totalPriceInEuros,
  counterProposalPreviousPriceInEuros = null,
  loading,
  expanded,
  onToggle,
  hasEstimate = false,
}: PriceSummaryProps) => {
  const { t, i18n } = useTranslation()
  const isFree = !loading && hasEstimate && totalPriceInEuros === 0
  const showStrikethroughPrevious =
    counterProposalPreviousPriceInEuros != null &&
    counterProposalPreviousPriceInEuros > totalPriceInEuros + 0.0001

  if (isFree) {
    return (
      <Box
        p={4}
        bg="green.50"
        _dark={{ bg: 'green.900/20' }}
        borderRadius="lg"
        border="2px solid"
        borderColor="green.200"
        _dark-borderColor="green.700"
      >
        <HStack justify="center" align="center" gap={3}>
          <Box
            p={2}
            bg="green.500"
            color="white"
            borderRadius="full"
            display="flex"
            alignItems="center"
            justifyContent="center"
          >
            <LuGift size={24} />
          </Box>
          <VStack align="start" gap={0}>
            <Text
              fontSize="lg"
              fontWeight="bold"
              color="green.600"
              _dark={{ color: 'green.400' }}
            >
              {t('pooling.booking.summary.freeTitle')}
            </Text>
            <Text
              fontSize="sm"
              color="green.600"
              _dark={{ color: 'green.400' }}
            >
              {t('pooling.booking.summary.freeSubtitle')}
            </Text>
          </VStack>
        </HStack>
      </Box>
    )
  }

  return (
    <Box
      p={4}
      bg="brand.50"
      _dark={{ bg: 'brand.900/20' }}
      borderRadius="lg"
      cursor="pointer"
      onClick={onToggle}
      transition="all 0.2s"
      _hover={{ bg: 'brand.100', _dark: { bg: 'brand.900/30' } }}
    >
      <HStack justify="space-between" align="center">
        <HStack gap={3}>
          <Box
            p={2}
            bg="brand.500"
            color="brand.contrast"
            borderRadius="md"
            display="flex"
            alignItems="center"
            justifyContent="center"
          >
            <LuReceipt size={18} />
          </Box>
          <VStack align="start" gap={0}>
            <Text fontSize="sm" color="gray.600" _dark={{ color: 'gray.400' }}>
              {t('pooling.booking.summary.total')}
            </Text>
            {loading ? (
              <Spinner size="sm" />
            ) : showStrikethroughPrevious ? (
              <HStack align="baseline" gap={2} flexWrap="wrap">
                <Text
                  as="span"
                  fontSize="sm"
                  fontWeight="medium"
                  color="gray.500"
                  _dark={{ color: 'gray.400' }}
                  textDecoration="line-through"
                >
                  {moneyFormat(
                    counterProposalPreviousPriceInEuros,
                    i18n.language
                  )}
                </Text>
                <Text fontSize="xl" fontWeight="bold" color="brand.fg">
                  {moneyFormat(totalPriceInEuros, i18n.language)}
                </Text>
              </HStack>
            ) : (
              <Text fontSize="xl" fontWeight="bold" color="brand.fg">
                {moneyFormat(totalPriceInEuros, i18n.language)}
              </Text>
            )}
          </VStack>
        </HStack>

        <HStack gap={2}>
          {!loading && (
            <Text fontSize="xs" color="brand.fg" fontWeight="medium">
              {expanded
                ? t('pooling.booking.summary.hideDetails')
                : t('pooling.booking.summary.showDetails')}
            </Text>
          )}
          <Box color="brand.fg">
            {expanded ? <LuChevronUp size={20} /> : <LuChevronDown size={20} />}
          </Box>
        </HStack>
      </HStack>
    </Box>
  )
}
