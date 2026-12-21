import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

import { stateActionProps, StateMessage } from './StateMessage'

/** The search failed: say so and retry the same URL (criteria are never dropped). */
export const SearchErrorState = ({ onRetry }: { onRetry: () => void }) => {
  const { t } = useTranslation()

  return (
    <StateMessage
      role="alert"
      tone="danger"
      icon="!"
      title={t('pooling.search.v2.error.title')}
      description={t('pooling.search.v2.error.description')}
    >
      <Button {...stateActionProps(true)} px={6} onClick={onRetry}>
        {t('pooling.search.v2.error.retry')}
      </Button>
    </StateMessage>
  )
}
