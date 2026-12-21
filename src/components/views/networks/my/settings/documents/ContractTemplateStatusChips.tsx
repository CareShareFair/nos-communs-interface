import { Badge, HStack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuLock } from 'react-icons/lu'

import { ContractTemplateStatus } from '@/graphql/api/generated'

import type { ContractTemplateRow } from './useNetworkContractTemplates'

/**
 * The small vocabulary of a template row: network default, draft, unpublished changes, and
 * the "non modifiable" lock of the Communo standard.
 */
export const ContractTemplateStatusChips = ({
  template,
}: {
  template: Pick<
    ContractTemplateRow,
    'status' | 'isDefault' | 'hasUnpublishedChanges'
  >
}) => {
  const { t } = useTranslation()
  const published = template.status === ContractTemplateStatus.Published

  return (
    <HStack gap={2} flexWrap="wrap">
      {template.isDefault && (
        <Badge colorPalette="brand" variant="solid" borderRadius="full">
          {t('contracts.templates.status.networkDefault')}
        </Badge>
      )}
      {!published && (
        <Badge colorPalette="yellow" variant="subtle" borderRadius="full">
          {t('contracts.templates.status.draft')}
        </Badge>
      )}
      {published && template.hasUnpublishedChanges && (
        <Badge colorPalette="orange" variant="subtle" borderRadius="full">
          {t('contracts.templates.status.unpublishedChanges')}
        </Badge>
      )}
    </HStack>
  )
}

export const StandardTemplateChip = () => {
  const { t } = useTranslation()

  return (
    <Badge colorPalette="gray" variant="subtle" borderRadius="full" gap={1}>
      <LuLock size={12} />
      {t('contracts.templates.status.notEditable')}
    </Badge>
  )
}
