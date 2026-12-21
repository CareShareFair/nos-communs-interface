import { Badge, Box, HStack, Icon, Text, VStack } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { IconType } from 'react-icons'
import { FiCalendar, FiDroplet, FiShoppingBag, FiTag } from 'react-icons/fi'

import { useColorModeValue } from '@/components/ui/color-mode'
import { moneyFormat } from '@/utils/money'

type Props = {
  lastTechnicalCheck?: string | null
  nextScheduledCheck?: string | null
  purchasePriceInCents?: number | null
  acquiredAt?: string | null
  lastCleaningAt?: string | null
  nextCleaningDueAt?: string | null
  cleaningFrequencyDays?: number | null
  formatDate: (iso: string) => string
  /** Extra rows appended after the built-in ones. */
  children?: ReactNode
}

/** Due today or earlier, compared on the calendar day (no time zone drift). */
const isDue = (iso: string) =>
  iso.slice(0, 10) <= new Date().toLocaleDateString('sv-SE')

export function MaintenanceSummaryRow({
  icon,
  label,
  children,
}: {
  icon: IconType
  label: string
  children: ReactNode
}) {
  const textColor = useColorModeValue('gray.700', 'gray.200')
  const iconColor = useColorModeValue('brand.600', 'brand.400')

  return (
    <Box>
      <HStack mb={2}>
        <Icon as={icon} color={iconColor} />
        <Text fontWeight="bold" color={textColor}>
          {label}
        </Text>
      </HStack>
      <Box color={textColor}>{children}</Box>
    </Box>
  )
}

export function MaintenanceSummaryCard({
  lastTechnicalCheck,
  nextScheduledCheck,
  purchasePriceInCents,
  acquiredAt,
  lastCleaningAt,
  nextCleaningDueAt,
  cleaningFrequencyDays,
  formatDate,
  children,
}: Props) {
  const { t, i18n } = useTranslation()
  const sidebarBg = useColorModeValue('brand.50', 'gray.800')
  const textColor = useColorModeValue('gray.700', 'gray.200')

  return (
    <Box bg={sidebarBg} borderRadius="lg" boxShadow="sm" p={6}>
      <Text fontWeight="bold" fontSize="lg" mb={4} color={textColor}>
        {t('pooling.logBook.maintenance_summary')}
      </Text>

      <VStack gap={4} align="stretch">
        <MaintenanceSummaryRow
          icon={FiCalendar}
          label={t('pooling.logBook.last_check.label')}
        >
          {lastTechnicalCheck
            ? formatDate(lastTechnicalCheck)
            : t('pooling.logBook.last_check.unknown')}
        </MaintenanceSummaryRow>
        <MaintenanceSummaryRow
          icon={FiCalendar}
          label={t('pooling.logBook.next_check.label')}
        >
          {nextScheduledCheck
            ? formatDate(nextScheduledCheck)
            : t('pooling.logBook.next_check.unknown')}
        </MaintenanceSummaryRow>
        {(cleaningFrequencyDays || lastCleaningAt) && (
          <MaintenanceSummaryRow
            icon={FiDroplet}
            label={t('pooling.logBook.cleaning.last')}
          >
            {lastCleaningAt
              ? formatDate(lastCleaningAt)
              : t('pooling.logBook.cleaning.never')}
          </MaintenanceSummaryRow>
        )}
        {cleaningFrequencyDays && nextCleaningDueAt && (
          <MaintenanceSummaryRow
            icon={FiDroplet}
            label={t('pooling.logBook.cleaning.next')}
          >
            <HStack gap={2} flexWrap="wrap">
              <Text as="span">{formatDate(nextCleaningDueAt)}</Text>
              {isDue(nextCleaningDueAt) && (
                <Badge colorPalette="orange" variant="solid" size="sm">
                  {t('pooling.logBook.cleaning.due')}
                </Badge>
              )}
            </HStack>
            <Text fontSize="xs" color="fg.muted">
              {t('pooling.logBook.cleaning.frequency', {
                count: cleaningFrequencyDays,
              })}
            </Text>
          </MaintenanceSummaryRow>
        )}
        {children}
        {purchasePriceInCents != null && (
          <MaintenanceSummaryRow
            icon={FiTag}
            label={t('pooling.logBook.purchasePrice.label')}
          >
            {moneyFormat(purchasePriceInCents / 100, i18n.language)}
          </MaintenanceSummaryRow>
        )}
        {acquiredAt && (
          <MaintenanceSummaryRow
            icon={FiShoppingBag}
            label={t('pooling.logBook.acquiredAt.label')}
          >
            {formatDate(acquiredAt)}
          </MaintenanceSummaryRow>
        )}
      </VStack>
    </Box>
  )
}
