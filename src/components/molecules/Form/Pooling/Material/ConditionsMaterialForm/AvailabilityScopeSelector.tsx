import { SimpleGrid, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { CheckboxCard } from '@/components/ui/checkbox-card'
import { AvailabilityScope } from '@/domain/pooling/periodConfig'

interface AvailabilityScopeSelectorProps {
  value: AvailabilityScope
  onChange: (scope: AvailabilityScope) => void
  label?: string
}

export const AvailabilityScopeSelector: React.FC<
  AvailabilityScopeSelectorProps
> = ({ value, onChange, label }) => {
  const { t } = useTranslation()

  const memberChecked = value === 'MEMBER_ONLY' || value === 'BOTH'
  const communityChecked = value === 'COMMUNITY_ONLY' || value === 'BOTH'

  const handleMemberChange = (checked: boolean) => {
    if (checked && communityChecked) {
      onChange('BOTH')
    } else if (checked) {
      onChange('MEMBER_ONLY')
    } else if (communityChecked) {
      onChange('COMMUNITY_ONLY')
    }
    // Ignore if both would be unchecked — at least one must stay selected
  }

  const handleCommunityChange = (checked: boolean) => {
    if (checked && memberChecked) {
      onChange('BOTH')
    } else if (checked) {
      onChange('COMMUNITY_ONLY')
    } else if (memberChecked) {
      onChange('MEMBER_ONLY')
    }
    // Ignore if both would be unchecked — at least one must stay selected
  }

  return (
    <div>
      <Text fontSize="sm" fontWeight="medium" mb={2}>
        {label ?? t('pooling.form.conditions.availabilityScope.label')}
      </Text>
      <SimpleGrid columns={2} gap={3}>
        <CheckboxCard
          checked={memberChecked}
          onCheckedChange={(e) => handleMemberChange(Boolean(e.checked))}
          label={t('pooling.form.conditions.availabilityScope.member')}
          description={t(
            'pooling.form.conditions.availabilityScope.memberDescription'
          )}
          indicatorPlacement="start"
        />
        <CheckboxCard
          checked={communityChecked}
          onCheckedChange={(e) => handleCommunityChange(Boolean(e.checked))}
          label={t('pooling.form.conditions.availabilityScope.community')}
          description={t(
            'pooling.form.conditions.availabilityScope.communityDescription'
          )}
          indicatorPlacement="start"
        />
      </SimpleGrid>
    </div>
  )
}
