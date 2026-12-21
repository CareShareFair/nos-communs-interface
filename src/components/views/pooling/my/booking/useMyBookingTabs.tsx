import { useTranslation } from 'react-i18next'

import { TabItem } from '@/components/layout/TabNavigationLayout'
import { useContextualPath } from '@/hooks/useContextualPath'

export const enum MyBookingTabs {
  AS_OWNER = 'AS_OWNER',
  REQUESTS = 'REQUESTS',
}

export const useMyBookingTabs = (): TabItem[] => {
  const { t } = useTranslation()
  const { generateContextualPath } = useContextualPath()
  const asOwnerPath = generateContextualPath('bookingsAsOwner')
  const requestsPath = generateContextualPath('bookingsRequests')

  return [
    {
      key: MyBookingTabs.AS_OWNER,
      name: t('pooling.booking.index.title', {
        context: 'as_owner',
      }),
      path: asOwnerPath,
    },
    {
      key: MyBookingTabs.REQUESTS,
      name: t('pooling.booking.index.title', {
        context: 'my_requests',
      }),
      path: requestsPath,
    },
  ]
}
