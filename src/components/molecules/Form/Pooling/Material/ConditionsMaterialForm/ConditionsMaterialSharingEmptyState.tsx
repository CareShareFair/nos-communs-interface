import { useTranslation } from 'react-i18next'
import { FaCompass } from 'react-icons/fa'

import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

export const ConditionsMaterialSharingEmptyState = () => {
  const { t } = useTranslation()

  return (
    <EmptyState
      title={t(
        'pooling.form.conditions.sharingEmptyState.joinCommunities.title'
      )}
      description={t(
        'pooling.form.conditions.sharingEmptyState.joinCommunities.description'
      )}
      icon={<FaCompass size={36} />}
    >
      <Button variant="solid" colorPalette="brand" asChild>
        <Link to={CommunitiesRoutes.Discover}>
          {t(
            'pooling.form.conditions.sharingEmptyState.joinCommunities.ctaDiscover'
          )}
        </Link>
      </Button>
    </EmptyState>
  )
}
