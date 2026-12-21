import { Button, HStack, Stack, Text } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuEye, LuHouse, LuNotebookText, LuPencil } from 'react-icons/lu'

import { communityPeekHref } from '@/components/admin/communities/communityLinks'
import { canonicalise } from '@/components/admin/list/core/canonicalise'
import { emptyListSpec } from '@/components/admin/list/core/listSpec'
import { fieldOf } from '@/components/admin/list/core/entityConfig'
import { namesOf } from '@/components/admin/list/namesOf'
import { ChoiceBadge, DateCell } from '@/components/admin/list/table/listCells'
import { useListRowsQuery } from '@/components/admin/list/useListRowsQuery'
import { DataListItem, DataListRoot } from '@/components/ui/data-list'
import {
  AdminMaterialsListDocument,
  type AdminMaterialsList_MaterialFragment,
  type AdminMaterialsListQuery,
} from '@/graphql/api/generated'
import { Link } from '@/routing'

import {
  type AdminMaterialListRow,
  materialSlugOfId,
} from './adminMaterialListRow'
import {
  MaterialBadges,
  MaterialOwner,
  materialMetadata,
} from './materialColumns'
import {
  materialEditHref,
  materialLogBookHref,
  materialPublicHref,
} from './materialLinks'
import { MATERIAL_LIST_CONFIG } from './materialListConfig'

const T = 'admin:list.materials'
const connectionOf = (data: AdminMaterialsListQuery | undefined) =>
  data?.adminMaterials
const toRow = (node: AdminMaterialsList_MaterialFragment): AdminMaterialListRow => ({
  ...node,
  rowKey: node.id,
})

/**
 * The material a preview shows: its row when it is on the page, otherwise the material read
 * through the list itself (`slug eq`, its identifier being its slug: a link, the palette).
 */
export function useAdminMaterialPeek(
  peekId: string | null,
  rows: readonly AdminMaterialListRow[]
) {
  const row = rows.find(({ id }) => id === peekId)
  const slug = peekId ? materialSlugOfId(peekId) : ''
  const spec = useMemo(
    () =>
      canonicalise({
        ...emptyListSpec('material'),
        includeDemo: true,
        filters: [{ field: 'slug', op: 'eq', values: [slug || '-'] }],
      }),
    [slug]
  )
  const read = useListRowsQuery(
    AdminMaterialsListDocument,
    connectionOf,
    toRow,
    spec,
    1,
    1,
    !!peekId && !row
  )
  const material: AdminMaterialListRow | undefined = row ?? read.rows[0]
  return {
    material,
    loading: read.loading && !material,
    notFound:
      !row && !read.loading && !read.error && read.totalCount === 0,
  }
}

export type AdminMaterialPeekData = ReturnType<typeof useAdminMaterialPeek>

/** The body of a material's preview: its key facts and the ways to its pages. */
export function AdminMaterialPeekContent({
  peek,
}: {
  peek: AdminMaterialPeekData
}) {
  const { t } = useTranslation()
  const { material } = peek
  if (!material)
    return (
      <Text color="fg.muted">
        {peek.loading
          ? t('global:loading')
          : peek.notFound
            ? t(`${T}.peek.notFound`)
            : t('admin:list.peek.error')}
      </Text>
    )

  const slug = material.slug
  const networks = namesOf(material.mainOwnershipCircle?.networkNames)
  const circle = material.mainOwnershipCircle

  return (
    <Stack gap="5">
      <Stack gap="2">
        {materialMetadata(material) && (
          <Text color="fg.muted">{materialMetadata(material)}</Text>
        )}
        <MaterialBadges material={material} t={t} />
      </Stack>

      <DataListRoot orientation="horizontal" size="sm">
        <DataListItem
          label={t(`${T}.fields.slug`)}
          value={<Text fontFamily="mono">{slug}</Text>}
        />
        <DataListItem
          label={t(`${T}.fields.status`)}
          value={
            <ChoiceBadge
              choices={fieldOf(MATERIAL_LIST_CONFIG, 'status')?.choices}
              value={material.status}
            />
          }
        />
        <DataListItem
          label={t(`${T}.peek.category`)}
          value={material.category?.name ?? '—'}
        />
        <DataListItem
          label={t(`${T}.columns.owner`)}
          value={<MaterialOwner material={material} t={t} />}
        />
        <DataListItem
          label={t(`${T}.fields.network`)}
          value={networks.length > 0 ? networks.join(', ') : '—'}
        />
        <DataListItem
          label={t(`${T}.fields.bookingsCount`)}
          value={material.bookingsCount ?? '—'}
        />
        <DataListItem
          label={t(`${T}.fields.lastBookedAt`)}
          value={<DateCell value={material.lastBookedAt} />}
        />
        <DataListItem
          label={t(`${T}.fields.createdAt`)}
          value={<DateCell value={material.createdAt} />}
        />
        <DataListItem
          label={t(`${T}.fields.updatedAt`)}
          value={<DateCell value={material.updatedAt} />}
        />
      </DataListRoot>

      <HStack gap="2" wrap="wrap">
        <Button size="xs" variant="outline" asChild>
          <Link to={materialPublicHref(slug)}>
            <LuEye aria-hidden />
            {t(`${T}.actions.publicPage`)}
          </Link>
        </Button>
        <Button size="xs" variant="outline" asChild>
          <Link to={materialEditHref(slug)}>
            <LuPencil aria-hidden />
            {t('admin:actions.edit')}
          </Link>
        </Button>
        <Button size="xs" variant="outline" asChild>
          <Link to={materialLogBookHref(slug)}>
            <LuNotebookText aria-hidden />
            {t('admin:materials.actions.logBook')}
          </Link>
        </Button>
        {circle && (
          <Button size="xs" variant="outline" asChild>
            <Link to={communityPeekHref(circle.id)}>
              <LuHouse aria-hidden />
              {t(`${T}.actions.ownerCommunity`)}
            </Link>
          </Button>
        )}
      </HStack>
    </Stack>
  )
}
