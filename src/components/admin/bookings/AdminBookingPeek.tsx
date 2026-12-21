import {
  Button,
  HStack,
  Link as ChakraLink,
  Stack,
  Text,
  Wrap,
} from '@chakra-ui/react'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuExternalLink, LuMapPin, LuUser } from 'react-icons/lu'

import { fieldOf } from '@/components/admin/list/core/entityConfig'
import { namesOf } from '@/components/admin/list/namesOf'
import { ChoiceBadge } from '@/components/admin/list/table/listCells'
import { DataListItem, DataListRoot } from '@/components/ui/data-list'
import { Link } from '@/routing'

import {
  type AdminBookingListRow,
  borrowerNameOf,
  formatCents,
  formatParisDateTime,
} from './adminBookingListRow'
import { BookingHistory } from './BookingHistory'
import {
  communityPeekHref,
  materialPageHref,
  userPeekHref,
} from './bookingLinks'
import { BOOKING_LIST_CONFIG } from './bookingListConfig'
import { BookingSupportActions } from './BookingSupportActions'

const T = 'admin:list.bookings'

/**
 * The booking a preview shows: its row on the page. A booking is read only through the list
 * (`adminMaterialBookings`), so a preview asked for a booking of another page says so.
 */
export function useAdminBookingPeek(
  peekId: string | null,
  rows: readonly AdminBookingListRow[],
  loading: boolean
) {
  const booking = rows.find(({ id }) => id === peekId)
  return { booking, loading: loading && !booking }
}

export type AdminBookingPeekData = ReturnType<typeof useAdminBookingPeek>

/** A name that opens a page or a preview, « — » without one. */
function LinkedName({ name, href }: { name?: string; href?: string }) {
  if (!name) return <Text color="fg.muted">—</Text>
  if (!href) return <Text>{name}</Text>
  return (
    <ChakraLink asChild variant="underline">
      <Link to={href}>{name}</Link>
    </ChakraLink>
  )
}

function OutlineLink({
  href,
  icon,
  children,
}: {
  href: string
  icon: ReactNode
  children: ReactNode
}) {
  return (
    <Button size="xs" variant="outline" asChild>
      <Link to={href}>
        {icon}
        {children}
      </Link>
    </Button>
  )
}

/**
 * The body of a booking's preview: its facts, the ways to the records around it, the support
 * actions (reminders, a message to the parties) and its history.
 */
export function AdminBookingPeekContent({
  peek,
}: {
  peek: AdminBookingPeekData
}) {
  const { t, i18n } = useTranslation()
  const { booking } = peek
  // Bumped after an action, so that the history shows it.
  const [historyVersion, setHistoryVersion] = useState(0)
  if (!booking)
    return (
      <Text color="fg.muted">
        {peek.loading ? t('global:loading') : t(`${T}.peek.notOnPage`)}
      </Text>
    )

  const choices = (id: string) => fieldOf(BOOKING_LIST_CONFIG, id)?.choices
  const material = booking.material
  const owner = material?.mainOwnershipCircle
  const borrower = booking.user
  const networks = namesOf(booking.circle?.networkNames)
  const pickedUpBy = booking.pickedUpBy?.fullname

  return (
    <Stack gap="5">
      <Wrap gap="2">
        <ChoiceBadge choices={choices('status')} value={booking.status} />
        <ChoiceBadge
          choices={choices('pickedUp')}
          value={String(!!booking.pickedUpAt)}
        />
      </Wrap>

      <DataListRoot orientation="horizontal" size="sm">
        <DataListItem
          label={t(`${T}.fields.materialName`)}
          value={
            <LinkedName
              name={material?.name}
              href={material ? materialPageHref(material.slug) : undefined}
            />
          }
        />
        <DataListItem
          label={t(`${T}.fields.borrowerName`)}
          value={
            <LinkedName
              name={borrowerNameOf(booking)}
              href={borrower ? userPeekHref(borrower.id) : undefined}
            />
          }
        />
        <DataListItem
          label={t(`${T}.fields.borrowerCommunity`)}
          value={
            <LinkedName
              name={booking.circle?.name}
              href={
                booking.circle
                  ? communityPeekHref(booking.circle.id)
                  : undefined
              }
            />
          }
        />
        <DataListItem
          label={t(`${T}.fields.ownerCommunity`)}
          value={
            <LinkedName
              name={owner?.name}
              href={owner ? communityPeekHref(owner.id) : undefined}
            />
          }
        />
        <DataListItem
          label={t(`${T}.peek.networks`)}
          value={networks.length ? networks.join(', ') : '—'}
        />
        <DataListItem
          label={t(`${T}.fields.startDate`)}
          value={formatParisDateTime(booking.startDate)}
        />
        <DataListItem
          label={t(`${T}.fields.endDate`)}
          value={formatParisDateTime(booking.endDate)}
        />
        <DataListItem
          label={t(`${T}.peek.pickedUpAt`)}
          value={
            booking.pickedUpAt
              ? pickedUpBy
                ? t(`${T}.peek.pickedUpBy`, {
                    date: formatParisDateTime(booking.pickedUpAt),
                    name: pickedUpBy,
                  })
                : formatParisDateTime(booking.pickedUpAt)
              : '—'
          }
        />
        <DataListItem
          label={t(`${T}.fields.price`)}
          value={formatCents(booking.price, i18n.language)}
        />
        <DataListItem
          label={t(`${T}.fields.createdAt`)}
          value={formatParisDateTime(booking.createdAt)}
        />
        <DataListItem
          label={t(`${T}.peek.reference`)}
          value={<Text fontFamily="mono">{booking.slug}</Text>}
        />
      </DataListRoot>

      <Stack gap="2">
        <Text fontSize="sm" color="fg.muted">
          {t(`${T}.peek.readOnly`)}
        </Text>
        <BookingSupportActions
          booking={booking}
          onDone={() => setHistoryVersion((version) => version + 1)}
        />
      </Stack>

      <HStack gap="2" wrap="wrap">
        {material && (
          <OutlineLink
            href={materialPageHref(material.slug)}
            icon={<LuExternalLink aria-hidden />}
          >
            {t(`${T}.actions.material`)}
          </OutlineLink>
        )}
        {borrower && (
          <OutlineLink
            href={userPeekHref(borrower.id)}
            icon={<LuUser aria-hidden />}
          >
            {t(`${T}.actions.borrower`)}
          </OutlineLink>
        )}
        {owner && (
          <OutlineLink
            href={communityPeekHref(owner.id)}
            icon={<LuMapPin aria-hidden />}
          >
            {t(`${T}.actions.ownerCommunity`)}
          </OutlineLink>
        )}
      </HStack>

      <BookingHistory bookingId={booking.id} version={historyVersion} />
    </Stack>
  )
}
