import {
  Badge,
  Button,
  HStack,
  IconButton,
  Image,
  Stack,
  Text,
} from '@chakra-ui/react'
import {
  CellContext,
  ColumnDef,
  createColumnHelper,
} from '@tanstack/react-table'
import { format } from 'date-fns'
import { useTranslation } from 'react-i18next'
import {
  LuEllipsis,
  LuEye,
  LuEyeOff,
  LuGlobe,
  LuPencil,
  LuUsers,
} from 'react-icons/lu'

import { InsuranceCertificateBadge } from '@/components/atoms/InsuranceCertificateBadge/InsuranceCertificateBadge'
import { Avatar } from '@/components/ui/avatar'
import { Tooltip } from '@/components/ui/tooltip'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'
import { dateFnsLocaleByAppLocale } from '@/utils/date'

export type AdminCommunitiesTableRow = {
  id: string
  slug: string
  name: string
  description?: string
  logo?: {
    contentUrl?: string
  }
  city?: string
  website?: string
  indexable: boolean
  membersCount: number
  parentName?: string
  createdAt?: string
  insuranceCertificate?: {
    validatedAt?: string | null
    expiresAt?: string | null
  } | null
}

export function useAdminCommunitiesTableColumns(): Array<
  ColumnDef<AdminCommunitiesTableRow>
> {
  const { t, i18n } = useTranslation()
  const locale = dateFnsLocaleByAppLocale(i18n.language)

  const columnHelper = createColumnHelper<AdminCommunitiesTableRow>()

  return [
    columnHelper.accessor('logo', {
      cell: (
        data: CellContext<
          AdminCommunitiesTableRow,
          AdminCommunitiesTableRow['logo']
        >
      ) => {
        const circle = data.row.original
        return circle.logo?.contentUrl ? (
          <Image
            src={circle.logo.contentUrl}
            alt={circle.name}
            boxSize="8"
            rounded="md"
            objectFit="cover"
          />
        ) : (
          <Avatar size="sm" name={circle.name} />
        )
      },
      header: () => <span>{t('admin:communities.table.logo')}</span>,
      size: 60,
      enableSorting: false,
      meta: {
        textAlign: 'center',
      },
    }),

    columnHelper.accessor('name', {
      cell: (data: CellContext<AdminCommunitiesTableRow, string>) => {
        const circle = data.row.original
        return (
          <Stack gap="1" maxW="300px">
            <Tooltip
              content={circle.description || 'Aucune description'}
              showArrow
            >
              <HStack gap={1} alignItems="center">
                <Text
                  fontWeight="medium"
                  maxLines={2}
                  wordBreak="break-word"
                  cursor="help"
                >
                  {circle.name}
                </Text>
                <InsuranceCertificateBadge
                  insuranceCertificate={
                    (circle as any).insuranceCertificateDocument || null
                  }
                  size="1em"
                />
              </HStack>
            </Tooltip>
            {circle.parentName && (
              <Text fontSize="xs" color="brand.fg">
                Parent: {circle.parentName}
              </Text>
            )}
          </Stack>
        )
      },
      header: () => <span>{t('admin:communities.table.name')}</span>,
      size: 300,
      enableSorting: true,
      meta: {
        textAlign: 'left',
      },
    }),

    columnHelper.accessor('city', {
      cell: (
        data: CellContext<AdminCommunitiesTableRow, string | undefined>
      ) => {
        const circle = data.row.original
        return (
          <Stack gap="1">
            <Text fontSize="sm">{circle.city || '-'}</Text>
            {circle.website && (
              <Text fontSize="xs" color="brand.fg" truncate>
                {circle.website}
              </Text>
            )}
          </Stack>
        )
      },
      header: () => <span>{t('admin:communities.table.location')}</span>,
      size: 180,
      enableSorting: false,
      meta: {
        textAlign: 'left',
      },
    }),

    columnHelper.accessor('membersCount', {
      cell: (data: CellContext<AdminCommunitiesTableRow, number>) => {
        return (
          <HStack gap="2">
            <LuUsers />
            <Text>{data.getValue()}</Text>
          </HStack>
        )
      },
      header: () => <span>{t('admin:communities.table.members')}</span>,
      size: 120,
      enableSorting: true,
      meta: {
        textAlign: 'left',
      },
    }),

    columnHelper.accessor('indexable', {
      cell: (data: CellContext<AdminCommunitiesTableRow, boolean>) => {
        const indexable = data.getValue()
        return (
          <Badge colorScheme={indexable ? 'green' : 'gray'} variant="subtle">
            {indexable ? (
              <HStack gap="1">
                <LuGlobe />
                <Text>{t('admin:communities.table.public')}</Text>
              </HStack>
            ) : (
              <HStack gap="1">
                <LuEyeOff />
                <Text>{t('admin:communities.table.private')}</Text>
              </HStack>
            )}
          </Badge>
        )
      },
      header: () => <span>{t('admin:communities.table.visibility')}</span>,
      size: 150,
      enableSorting: true,
      meta: {
        textAlign: 'left',
      },
    }),

    columnHelper.accessor('createdAt', {
      cell: (data: CellContext<AdminCommunitiesTableRow, string>) => {
        return (
          <Text color="fg.muted" fontSize="sm">
            {format(new Date(data.getValue()), 'EEE PP p', { locale })}
          </Text>
        )
      },
      header: () => <span>{t('admin:communities.table.createdAt')}</span>,
      size: 160,
      enableSorting: true,
      meta: {
        textAlign: 'left',
      },
    }),

    columnHelper.display({
      id: 'actions',
      cell: (data) => {
        const circle = data.row.original
        return (
          <HStack gap="2">
            <Button size="xs" variant="ghost" asChild>
              <Link
                to={generatePath(AdminRoutes.CommunityDetail, {
                  slug: circle.slug,
                })}
              >
                <LuEye />
                {t('admin:actions.view')}
              </Link>
            </Button>
            <Button size="xs" variant="ghost" asChild>
              <Link
                to={generatePath(AdminRoutes.CommunityEdit, {
                  slug: circle.slug,
                })}
              >
                <LuPencil />
                {t('admin:actions.edit')}
              </Link>
            </Button>
            <IconButton
              size="xs"
              variant="ghost"
              aria-label={t('admin:actions.more')}
            >
              <LuEllipsis />
            </IconButton>
          </HStack>
        )
      },
      header: () => <span />,
      size: 1,
      enableSorting: false,
      meta: {
        textAlign: 'right',
      },
    }),
  ] as Array<ColumnDef<AdminCommunitiesTableRow>>
}
