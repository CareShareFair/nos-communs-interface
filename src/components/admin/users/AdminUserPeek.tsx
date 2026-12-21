import { useQuery } from '@apollo/client/react'
import { Badge, Button, HStack, Stack, Text, Wrap } from '@chakra-ui/react'
import { format } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { LuPencil, LuUserCheck, LuUserX } from 'react-icons/lu'

import { useAuth } from '@/auth/useAuth'
import { ImpersonateUserButton } from '@/components/molecules/Table/User/ImpersonateUserButton'
import type { AdminUserTableRow } from '@/components/molecules/Table/User/useAdminUserTableColumns'
import { DataListItem, DataListRoot } from '@/components/ui/data-list'
import { AdminUserPeekDocument } from '@/graphql/api/generated'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import { AdminUserPeekMemberships } from './AdminUserPeekMemberships'

const COLUMN = 'admin:accountManagement.users.table'
const PEEK = 'admin:list.users.peek'

/** The roles worth a badge; `ROLE_USER` is everyone's. */
const ROLE_LABELS: Record<string, string> = {
  ROLE_ADMIN: `${PEEK}.roles.admin`,
  ROLE_SUPER_ADMIN: `${PEEK}.roles.superAdmin`,
}

const rolesOf = (roles: unknown): string[] => {
  const list = Array.isArray(roles)
    ? roles
    : roles && typeof roles === 'object'
      ? Object.values(roles)
      : []
  return list.filter(
    (role): role is string => typeof role === 'string' && role !== 'ROLE_USER'
  )
}

const dateOf = (value: string | null | undefined, withTime = false) =>
  value
    ? format(new Date(value), withTime ? 'dd/MM/yyyy HH:mm' : 'dd/MM/yyyy')
    : null

/**
 * The user a preview shows: the row of the page at once, completed by one small query (roles,
 * terms, memberships) that also serves a preview opened from a link whose user is not on the
 * page. For an admin the item query reads the user as the rows do (full name, counters, names),
 * so it shares the cache with them.
 */
export function useAdminUserPeek(
  peekId: string | null,
  rows: readonly AdminUserTableRow[]
) {
  const { data, loading, error } = useQuery(AdminUserPeekDocument, {
    variables: { id: peekId ?? '' },
    skip: !peekId,
  })
  const fetched = data?.user ?? undefined
  const row = rows.find(({ id }) => id === peekId)
  // The row first: it is what the table shows, and what row actions keep up to date.
  const user = row ?? (fetched as AdminUserTableRow | undefined)
  return {
    user,
    /** The fetched user: its memberships, which no row carries. */
    fetched,
    roles: rolesOf(fetched?.roles),
    termsAcceptedAt: fetched?.termsAcceptedAt,
    loading: loading && !user,
    notFound: !loading && !error && !!data && !data.user,
    failed: !!error && !user,
  }
}

export type AdminUserPeekData = ReturnType<typeof useAdminUserPeek>

/** The body of a user's preview: who, where, status, dates, activity and the row's actions. */
export function AdminUserPeekContent({
  peek,
  onRequestStatus,
}: {
  peek: AdminUserPeekData
  onUserUpdated: () => void
  /** « Activer » / « Désactiver », through the admin operations and their journal. */
  onRequestStatus: (user: AdminUserTableRow) => void
}) {
  const { t } = useTranslation()
  const { user: currentUser } = useAuth()
  const { user } = peek

  if (!user) {
    return (
      <Text color="fg.muted">
        {peek.loading
          ? t('global:loading')
          : peek.notFound
            ? t(`${PEEK}.notFound`)
            : t('admin:list.peek.error')}
      </Text>
    )
  }

  const context = user.gender
  const canImpersonate =
    Boolean(currentUser?.roles?.includes('ROLE_ADMIN')) &&
    currentUser?.id !== user.id
  const never = t(`${PEEK}.never`)
  const location = [user.postalCode, user.city].filter(Boolean).join(' ')

  return (
    <Stack gap="5">
      <Stack gap="2">
        <Text color="fg.muted" wordBreak="break-all">
          {user.email}
        </Text>
        <Wrap gap="2">
          <Badge colorPalette={user.enabled ? 'green' : 'red'}>
            {t(`${COLUMN}.status.${user.enabled ? 'enabled' : 'disabled'}`, {
              context,
            })}
          </Badge>
          <Badge colorPalette={user.confirmed ? 'blue' : 'orange'}>
            {t(`${PEEK}.${user.confirmed ? 'confirmed' : 'unconfirmed'}`)}
          </Badge>
          {user.totpEnabled && (
            <Badge colorPalette="green">{t(`${PEEK}.totp`)}</Badge>
          )}
          {user.fakeUser && <Badge>{t(`${PEEK}.fake`)}</Badge>}
          {peek.roles.map((role) => (
            <Badge key={role} colorPalette="purple">
              {ROLE_LABELS[role] ? t(ROLE_LABELS[role]) : role}
            </Badge>
          ))}
        </Wrap>
      </Stack>

      <DataListRoot orientation="horizontal" size="sm">
        <DataListItem label={t(`${COLUMN}.location`)} value={location || '—'} />
        <DataListItem
          label={t(`${COLUMN}.phoneNumber`)}
          value={user.phoneNumber?.nationalNumber || '—'}
        />
        <DataListItem
          label={t(`${COLUMN}.createdAt`)}
          value={dateOf(user.createdAt) ?? '—'}
        />
        <DataListItem
          label={t(`${COLUMN}.lastLoginAt`)}
          value={dateOf(user.lastLoginAt, true) ?? never}
        />
        <DataListItem
          label={t('admin:list.users.fields.termsAcceptedAt')}
          value={
            dateOf(peek.termsAcceptedAt) ??
            (peek.loading ? '…' : t(`${PEEK}.termsNotAccepted`))
          }
        />
        <DataListItem
          label={t(`${COLUMN}.managedMaterials`)}
          value={user.managedMaterialsCount ?? '—'}
        />
        <DataListItem
          label={t(`${COLUMN}.bookingsAsOwner`)}
          value={user.bookingsAsOwnerCount ?? '—'}
        />
        <DataListItem
          label={t(`${COLUMN}.bookingsAsBorrower`)}
          value={user.bookingsAsBorrowerCount ?? '—'}
        />
      </DataListRoot>

      <AdminUserPeekMemberships user={peek.fetched} />

      <HStack gap="2" wrap="wrap">
        <Button size="xs" variant="outline" asChild>
          <Link to={generatePath(AdminRoutes.UserEdit, { slug: user.slug! })}>
            <LuPencil aria-hidden />
            {t('admin:actions.edit')}
          </Link>
        </Button>
        {canImpersonate && (
          <ImpersonateUserButton user={user} variant="button" />
        )}
        <Button
          size="xs"
          variant="ghost"
          colorPalette={user.enabled ? 'red' : 'blue'}
          onClick={() => onRequestStatus(user)}
        >
          {user.enabled ? <LuUserX aria-hidden /> : <LuUserCheck aria-hidden />}
          {t(
            `admin:accountManagement.users.actions.${user.enabled ? 'disable' : 'enable'}`
          )}
        </Button>
      </HStack>
    </Stack>
  )
}
