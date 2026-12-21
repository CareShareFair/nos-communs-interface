import { useTranslation } from 'react-i18next'

import { PrimaryButton } from '@/components/atoms/Button'
import { CtaVertical } from '@/components/molecules/CTA/CtaVertical'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

import { useSavedSearchesContext } from './savedSearchesWording'

/**
 * No saved search yet: say how to save one, and go search. While the new search page is off,
 * the former wording: an alert is created from a search without results.
 */
export const MyAlertsEmptyState = () => {
  const { t } = useTranslation()
  const context = useSavedSearchesContext()

  return (
    <CtaVertical
      title={t('pooling.my_alerts.index.empty.title', { context })}
      description={t('pooling.my_alerts.index.empty.description', { context })}
      emphasisColor="brand.fg"
      buttons={[
        {
          key: 'searchBtn',
          component: (
            <PrimaryButton asChild>
              <Link to={PoolingRoutes.Search}>
                {t('pooling.my_alerts.index.empty.button', { context })}
              </Link>
            </PrimaryButton>
          ),
        },
      ]}
    />
  )
}
