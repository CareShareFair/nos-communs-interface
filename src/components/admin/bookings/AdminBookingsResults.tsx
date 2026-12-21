import { useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuExternalLink, LuMapPin, LuUser } from 'react-icons/lu'

import type { ListSpec } from '@/components/admin/list/core/listSpec'
import { ListResults } from '@/components/admin/list/ListResults'
import type { ListPeek } from '@/components/admin/list/peek/useListPeek'
import { AdminListTable } from '@/components/admin/list/table/AdminListTable'
import { useListGroups } from '@/components/admin/list/useListGroups'
import { useNavigate } from '@/routing'
import { type Command, useRegisterCommands } from '@/services/commands'

import { type AdminBookingListRow, borrowerNameOf } from './adminBookingListRow'
import {
  AdminBookingPeekContent,
  useAdminBookingPeek,
} from './AdminBookingPeek'
import { bookingColumns } from './bookingColumns'
import {
  communityPeekHref,
  materialPageHref,
  userPeekHref,
} from './bookingLinks'
import { BOOKING_LIST_CONFIG } from './bookingListConfig'
import type { AdminBookingsListing } from './useAdminBookingsList'

const T = 'admin:list.bookings.commands'

/** The palette commands of the booking whose preview is open: the records around it. */
function usePeekCommands(booking: AdminBookingListRow | undefined) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const commands = useMemo((): Command[] => {
    if (!booking) return []
    const material = booking.material
    const borrower = booking.user
    const owner = material?.mainOwnershipCircle
    const list: Command[] = []
    if (material)
      list.push({
        id: 'peek.material',
        title: t(`${T}.material`, { name: material.name }),
        group: 'peek',
        icon: LuExternalLink,
        scope: 'peek',
        run: () => navigate(materialPageHref(material.slug)),
      })
    if (borrower)
      list.push({
        id: 'peek.borrower',
        title: t(`${T}.borrower`, { name: borrowerNameOf(booking) }),
        group: 'peek',
        icon: LuUser,
        scope: 'peek',
        run: () => navigate(userPeekHref(borrower.id)),
      })
    if (owner)
      list.push({
        id: 'peek.ownerCommunity',
        title: t(`${T}.ownerCommunity`, { name: owner.name }),
        group: 'peek',
        icon: LuMapPin,
        scope: 'peek',
        run: () => navigate(communityPeekHref(owner.id)),
      })
    return list
  }, [booking, t, navigate])
  useRegisterCommands(commands)
}

/** What answers the bookings spec: a refusal, an error, or the table and its preview. */
export function AdminBookingsResults({
  list,
  spec,
  onSpecChange,
  peek,
  sortHintId,
}: {
  list: AdminBookingsListing
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
  peek: ListPeek
  sortHintId: string
}) {
  const { t, i18n } = useTranslation()
  const regionId = useId()
  const groups = useListGroups(BOOKING_LIST_CONFIG, spec, list.rows)
  const peekData = useAdminBookingPeek(peek.peekId, list.rows, list.loading)
  usePeekCommands(peekData.booking)
  const columns = useMemo(
    () =>
      bookingColumns({
        t,
        locale: i18n.language,
        peekId: peek.peekId,
        peekRegionId: regionId,
        onOpenPeek: peek.open,
      }),
    [t, i18n.language, peek.peekId, regionId, peek.open]
  )

  return (
    <ListResults
      config={BOOKING_LIST_CONFIG}
      spec={spec}
      onSpecChange={onSpecChange}
      refusal={list.refusal}
      error={list.error}
      onRetry={() => void list.refetch()}
      stale={list.stale}
      peek={peek}
      regionId={regionId}
      peekTitle={peekData.booking?.material?.name ?? t('admin:list.peek.title')}
      peekContent={<AdminBookingPeekContent peek={peekData} />}
    >
      <AdminListTable
        config={BOOKING_LIST_CONFIG}
        rows={list.rows}
        columns={columns}
        getRowId={(row) => row.id}
        recordIdOf={(row) => row.id}
        spec={spec}
        onSpecChange={onSpecChange}
        emptyState={list.loading ? t('global:loading') : t('admin:list.empty')}
        sortHintId={sortHintId}
        groups={groups}
        peekId={peek.peekId}
      />
    </ListResults>
  )
}
