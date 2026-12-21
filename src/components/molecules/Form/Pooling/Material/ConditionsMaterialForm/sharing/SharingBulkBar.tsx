import { Box, Button, HStack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

export interface PendingBulkAction {
  action: 'enable' | 'disable'
  targetCount: number
  scopeLabel: string
  onConfirm: () => void
  onCancel: () => void
}

export interface SharingBulkBarProps {
  scopeLabel: string
  busy: boolean
  /** "Enabled" filter view: enabling everything would leave the filter scope. */
  hideEnable?: boolean
  onEnableAll: () => void
  onDisableAll: () => void
  pending: PendingBulkAction | null
}

/**
 * Bulk enable/disable bar. The exhaustive IRI list is fetched on click (not
 * on page load); above the confirmation threshold the action is summarized
 * and must be confirmed — it also reaches communities not loaded in the UI.
 */
export const SharingBulkBar: React.FC<SharingBulkBarProps> = ({
  scopeLabel,
  busy,
  hideEnable = false,
  onEnableAll,
  onDisableAll,
  pending,
}) => {
  const { t } = useTranslation()

  return (
    <>
      <HStack
        justify="space-between"
        gap={3}
        px={3}
        py={2}
        borderWidth="1px"
        borderStyle="dashed"
        borderColor="border"
        borderRadius="xl"
      >
        <Text fontSize="xs" color="fg.muted" minW={0}>
          {t('pooling.form.conditions.sharing.bulk.scope', {
            scope: scopeLabel,
          })}
        </Text>
        <HStack gap={2} flexShrink={0}>
          {!hideEnable && (
            <Button
              size="xs"
              colorPalette="brand"
              onClick={onEnableAll}
              loading={busy}
            >
              {t('pooling.form.conditions.sharing.bulk.enableAll')}
            </Button>
          )}
          <Button
            size="xs"
            variant="outline"
            colorPalette="gray"
            onClick={onDisableAll}
            loading={busy}
          >
            {t('pooling.form.conditions.sharing.bulk.disableAll')}
          </Button>
        </HStack>
      </HStack>

      {pending && (
        <Box
          borderWidth="1px"
          borderColor="brand.300"
          _dark={{ borderColor: 'brand.700', bg: 'brand.900/20' }}
          bg="brand.50"
          borderRadius="xl"
          px={4}
          py={3}
        >
          <Text fontSize="sm" fontWeight="semibold">
            {t(
              pending.action === 'enable'
                ? 'pooling.form.conditions.sharing.bulk.confirmEnableTitle'
                : 'pooling.form.conditions.sharing.bulk.confirmDisableTitle',
              { count: pending.targetCount }
            )}
          </Text>
          <Text fontSize="xs" color="fg.muted" mt={1}>
            {t('pooling.form.conditions.sharing.bulk.confirmHint', {
              scope: pending.scopeLabel,
            })}
          </Text>
          <HStack gap={2} mt={3}>
            <Button size="xs" colorPalette="brand" onClick={pending.onConfirm}>
              {t('global:confirm')}
            </Button>
            <Button
              size="xs"
              variant="outline"
              colorPalette="gray"
              onClick={pending.onCancel}
            >
              {t('global:cancel')}
            </Button>
          </HStack>
        </Box>
      )}
    </>
  )
}
