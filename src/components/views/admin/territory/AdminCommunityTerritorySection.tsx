import { useQuery } from '@apollo/client/react'
import { HStack, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { FormSection } from '@/components/ui/form-section'
import {
  needsPopulationValidation,
  territorySourceStatus,
} from '@/domain/territory/territoryStatus'
import { TerritorySummary } from '@/domain/territory/TerritorySummary'
import {
  AdminCommunityTerritorySectionDocument,
  CommunityType,
} from '@/graphql/api/generated'

import { AdminValidatePopulationButton } from './AdminValidatePopulationButton'

/** A local-authority community's territory, with the validation of a declared population. */
export const AdminCommunityTerritorySection = ({
  circleId,
}: {
  circleId: string
}) => {
  const { t } = useTranslation()
  const { data } = useQuery(AdminCommunityTerritorySectionDocument, {
    variables: { id: circleId },
  })
  const circle = data?.circle
  if (!circle) return null
  const status = territorySourceStatus(circle)
  if (circle.type !== CommunityType.LocalAuthority && status === 'none')
    return null

  return (
    <FormSection
      title={t('admin:territory.community.title')}
      description={t('admin:territory.community.description')}
    >
      <Stack gap="4">
        {status === 'none' ? (
          <Text color="fg.muted">{t('admin:territory.community.none')}</Text>
        ) : (
          <TerritorySummary territory={circle} />
        )}
        {needsPopulationValidation(circle) && (
          <HStack>
            <AdminValidatePopulationButton
              target="circle"
              id={circle.id}
              name={circle.name}
              population={circle.territoryPopulation}
            />
          </HStack>
        )}
      </Stack>
    </FormSection>
  )
}
