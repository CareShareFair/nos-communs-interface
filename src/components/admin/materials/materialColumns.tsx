import { Badge, Link as ChakraLink, Stack, Text, Wrap } from '@chakra-ui/react'
import type { ColumnDef } from '@tanstack/react-table'

import { communityPeekHref } from '@/components/admin/communities/communityLinks'
import { fieldOf } from '@/components/admin/list/core/entityConfig'
import { namesOf } from '@/components/admin/list/namesOf'
import {
  ChoiceBadge,
  CountCell,
  DateCell,
} from '@/components/admin/list/table/listCells'
import { GroupNamesCell } from '@/components/admin/list/table/NamesCell'
import { PeekNameButton } from '@/components/admin/list/table/PeekNameButton'
import { Link } from '@/routing'

import { type AdminMaterialListRow, neverBooked } from './adminMaterialListRow'
import { MATERIAL_LIST_CONFIG } from './materialListConfig'
import { MaterialRowActions } from './MaterialRowActions'

type T = (key: string, options?: Record<string, unknown>) => string

const T_ = 'admin:list.materials'

/** « Marque • Modèle • Référence », as the former list wrote it. */
export const materialMetadata = (row: AdminMaterialListRow): string =>
  [row.brand, row.model, row.reference].filter(Boolean).join(' • ')

/** « Modèle », « Sans photo », « Jamais réservé »: what tells a material needs care. */
export function MaterialBadges({
  material,
  t,
  withTemplate = true,
}: {
  material: AdminMaterialListRow
  t: T
  withTemplate?: boolean
}) {
  const badges = [
    withTemplate && material.template && { key: 'template', palette: 'purple' },
    material.hasPhoto === false && { key: 'noPhoto', palette: 'orange' },
    neverBooked(material) && { key: 'neverBooked', palette: 'yellow' },
  ].filter(Boolean) as { key: string; palette: string }[]
  if (badges.length === 0) return null
  return (
    <Wrap gap="1">
      {badges.map(({ key, palette }) => (
        <Badge key={key} size="sm" colorPalette={palette}>
          {t(`${T_}.badges.${key}`)}
        </Badge>
      ))}
    </Wrap>
  )
}

/** The owner: its community, as a link to that community's preview, or the person. */
export function MaterialOwner({
  material,
  t,
}: {
  material: AdminMaterialListRow
  t: T
}) {
  const circle = material.mainOwnershipCircle
  if (circle)
    return (
      <ChakraLink asChild variant="underline" fontSize="sm">
        <Link to={communityPeekHref(circle.id)}>{circle.name}</Link>
      </ChakraLink>
    )
  const person = material.mainOwnershipUser?.fullname
  return person ? (
    <Text fontSize="sm">{person}</Text>
  ) : (
    <Text fontSize="sm" color="fg.muted">
      {t('admin:materials.table.noOwner')}
    </Text>
  )
}

export interface MaterialColumnsOptions {
  t: T
  peekId: string | null
  peekRegionId: string
  onOpenPeek: (id: string, trigger: HTMLElement) => void
  onForkAsTemplate: (row: AdminMaterialListRow) => void
  onDelete: (row: AdminMaterialListRow) => void
  onToggleStatus: (row: AdminMaterialListRow) => void
}

/**
 * The columns of the materials list. Each id is the `column` its fields name in the config,
 * which gives it its sort arrow and its funnel.
 */
export function materialColumns({
  t,
  peekId,
  peekRegionId,
  onOpenPeek,
  onForkAsTemplate,
  onDelete,
  onToggleStatus,
}: MaterialColumnsOptions): ColumnDef<AdminMaterialListRow>[] {
  const header = (key: string) => () => <span>{t(key)}</span>
  return [
    {
      id: 'name',
      accessorKey: 'name',
      header: header(`${T_}.fields.name`),
      size: 320,
      meta: { textAlign: 'left' },
      cell: ({ row: { original: material } }) => (
        <Stack gap="1" align="flex-start">
          <PeekNameButton
            id={material.id}
            expanded={material.id === peekId}
            regionId={peekRegionId}
            onOpen={onOpenPeek}
          >
            {material.name || material.slug}
          </PeekNameButton>
          {materialMetadata(material) && (
            <Text fontSize="xs" color="fg.muted">
              {materialMetadata(material)}
            </Text>
          )}
          {material.template && (
            <Badge size="sm" colorPalette="purple">
              {t(`${T_}.badges.template`)}
            </Badge>
          )}
        </Stack>
      ),
    },
    {
      id: 'category',
      accessorFn: (row) => row.category?.name ?? '',
      header: header(`${T_}.fields.category`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => (
        <Text fontSize="sm" color={row.original.category ? undefined : 'fg.muted'}>
          {row.original.category?.name ?? '—'}
        </Text>
      ),
    },
    {
      id: 'owner',
      accessorFn: (row) =>
        row.mainOwnershipCircle?.name ?? row.mainOwnershipUser?.fullname ?? '',
      header: header(`${T_}.columns.owner`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => <MaterialOwner material={row.original} t={t} />,
    },
    {
      id: 'network',
      accessorFn: (row) =>
        namesOf(row.mainOwnershipCircle?.networkNames).join(', '),
      header: header(`${T_}.fields.network`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => (
        <GroupNamesCell
          names={namesOf(row.original.mainOwnershipCircle?.networkNames)}
        />
      ),
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: header(`${T_}.fields.status`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => (
        <ChoiceBadge
          choices={fieldOf(MATERIAL_LIST_CONFIG, 'status')?.choices}
          value={row.original.status}
        />
      ),
    },
    {
      id: 'care',
      accessorFn: (row) => String(row.hasPhoto),
      header: header(`${T_}.columns.care`),
      meta: { textAlign: 'left' },
      cell: ({ row: { original: material } }) =>
        material.hasPhoto !== false && !neverBooked(material) ? (
          <Text color="fg.muted">—</Text>
        ) : (
          <MaterialBadges material={material} t={t} withTemplate={false} />
        ),
    },
    {
      id: 'bookingsCount',
      accessorFn: (row) => row.bookingsCount ?? 0,
      header: header(`${T_}.fields.bookingsCount`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => (
        <CountCell value={row.original.bookingsCount ?? undefined} />
      ),
    },
    {
      id: 'lastBookedAt',
      accessorKey: 'lastBookedAt',
      header: header(`${T_}.fields.lastBookedAt`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => <DateCell value={row.original.lastBookedAt} />,
    },
    {
      id: 'createdAt',
      accessorKey: 'createdAt',
      header: header(`${T_}.fields.createdAt`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => <DateCell value={row.original.createdAt} />,
    },
    {
      id: 'updatedAt',
      accessorKey: 'updatedAt',
      header: header(`${T_}.fields.updatedAt`),
      meta: { textAlign: 'left' },
      cell: ({ row }) => <DateCell value={row.original.updatedAt} />,
    },
    {
      id: 'actions',
      header: () => <span />,
      size: 1,
      enableSorting: false,
      meta: { textAlign: 'right' },
      cell: ({ row }) => (
        <MaterialRowActions
          material={row.original}
          onForkAsTemplate={onForkAsTemplate}
          onDelete={onDelete}
          onToggleStatus={onToggleStatus}
        />
      ),
    },
  ]
}
