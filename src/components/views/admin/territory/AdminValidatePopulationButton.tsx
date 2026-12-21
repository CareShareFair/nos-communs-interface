import { useMutation } from '@apollo/client/react'
import { Button } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuBadgeCheck } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { formatPopulation } from '@/domain/territory/population'
import {
  AdminNetworkTerritoryPanelDocument,
  AdminValidateCirclePopulationDocument,
  AdminValidateNetworkPopulationDocument,
} from '@/graphql/api/generated'

type Props = {
  target: 'network' | 'circle'
  id: string
  name: string
  population: number | null | undefined
  size?: 'xs' | 'sm' | 'md'
}

/**
 * Marks a declared population as checked: from then on the licence may be billed on it. The
 * figure is on the button, so the administrator validates what they read.
 */
export const AdminValidatePopulationButton = ({
  target,
  id,
  name,
  population,
  size = 'sm',
}: Props) => {
  const { t, i18n } = useTranslation()
  // A community's population feeds its networks' billable population: re-read the panel.
  const options = { refetchQueries: [AdminNetworkTerritoryPanelDocument] }
  const [validateNetwork, networkState] = useMutation(
    AdminValidateNetworkPopulationDocument,
    options
  )
  const [validateCircle, circleState] = useMutation(
    AdminValidateCirclePopulationDocument,
    options
  )
  const loading = networkState.loading || circleState.loading

  const validate = async () => {
    try {
      const variables = { input: { id } }
      if (target === 'network') await validateNetwork({ variables })
      else await validateCircle({ variables })
      toast.success(t('toasts:admin.territory.validate.success', { name }))
    } catch {
      toast.error(t('toasts:admin.territory.validate.error'))
    }
  }

  return (
    <Button
      size={size}
      colorPalette="green"
      loading={loading}
      onClick={() => void validate()}
    >
      <LuBadgeCheck />
      {population != null
        ? t('admin:territory.validate.withPopulation', {
            count: population,
            population: formatPopulation(population, i18n.language),
          })
        : t('admin:territory.validate.label')}
    </Button>
  )
}
