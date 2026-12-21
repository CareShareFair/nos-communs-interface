import { useTranslation } from 'react-i18next'
import { BsCalendar2Week } from 'react-icons/bs'

import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'

import type { BookingListView } from './list/bookingListViews'

type BookingsEmptyStateProps = {
  role: 'owner' | 'applicant'
  context?: 'circle'
  /** A view other than "all" says that this view is empty, not the whole list. */
  view?: BookingListView
  /** Search, picks or a period narrow the list: say so, and offer to clear them. */
  narrowed?: boolean
  onClear?: () => void
}

export const BookingsEmptyState = ({
  role,
  context,
  view = 'all',
  narrowed = false,
  onClear,
}: BookingsEmptyStateProps) => {
  const { t } = useTranslation()
  if (narrowed) {
    return (
      <EmptyState
        title={t('pooling.booking.listView.empty.filtered')}
        icon={<BsCalendar2Week size={24} />}
      >
        {onClear ? (
          <Button variant="outline" size="sm" onClick={onClear}>
            {t('pooling.booking.listView.search.clearAll')}
          </Button>
        ) : null}
      </EmptyState>
    )
  }
  if (view !== 'all') {
    return (
      <EmptyState
        title={t(`pooling.booking.listView.empty.${view}`)}
        icon={<BsCalendar2Week size={24} />}
      />
    )
  }
  const translationKey =
    role === 'owner'
      ? 'pooling.booking.index.empty.as_owner'
      : 'pooling.booking.index.empty.requests'

  return (
    <EmptyState
      title={t(`${translationKey}.title`, { context })}
      description={t(`${translationKey}.description`, { context })}
      icon={<BsCalendar2Week size={24} />}
    />
  )
}
