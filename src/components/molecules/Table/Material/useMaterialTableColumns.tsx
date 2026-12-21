import { Box, Flex, Image, Text, VStack } from '@chakra-ui/react'
import { CellContext, createColumnHelper } from '@tanstack/react-table'
import { type ReactNode, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuMapPin } from 'react-icons/lu'

import { Tag } from '@/components/ui/tag'
import { MaterialContextualButton } from '@/components/views/pooling/show/MaterialContextualButton'
import { MaterialTable_MaterialFragment } from '@/graphql/api/generated'
import {
  CommunitiesRoutes,
  PoolingRoutes,
  UserRoutes,
} from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'
import {
  getMaterialThumbnailContainerProps,
  getMaterialThumbnailImageFitProps,
  useImagePlaceholder,
  useImagePlaceholderBackdropGradient,
} from '@/utils/image'

export type MaterialTableRow = MaterialTable_MaterialFragment

export function useMaterialTableColumns(refetch?: () => void) {
  const { t } = useTranslation()
  const columnHelper = createColumnHelper<MaterialTableRow>()
  const placeholderImage = useImagePlaceholder()
  const placeholderBackdrop = useImagePlaceholderBackdropGradient()

  return useMemo(
    () => [
      columnHelper.accessor('name', {
        cell: (data: CellContext<MaterialTableRow, string>) => {
          const src =
            data.row.original.images?.edges?.[0]?.node?.contentUrl ||
            placeholderImage
          return (
            <Flex alignItems="center" gap={3}>
              <Box
                boxSize="30px"
                rounded="sm"
                overflow="hidden"
                flexShrink={0}
                {...getMaterialThumbnailContainerProps(
                  src,
                  placeholderBackdrop
                )}
              >
                <Image
                  src={src}
                  alt={data.getValue()}
                  w="full"
                  h="full"
                  {...getMaterialThumbnailImageFitProps(src)}
                />
              </Box>
              <VStack>
                <Link
                  to={generatePath(PoolingRoutes.Show, {
                    slug: data.row.original.slug,
                  })}
                >
                  {data.getValue()}
                </Link>
              </VStack>
            </Flex>
          )
        },
        header: () => (
          <span>{t('pooling.my_materials.index.table.name.label')}</span>
        ),
        size: Number.MAX_SAFE_INTEGER,
        enableSorting: false,
        meta: {
          textAlign: 'left',
        },
      }),
      columnHelper.accessor('brand', {
        cell: (data: CellContext<MaterialTableRow, string | undefined>) => {
          return data.getValue() || '-'
        },
        header: () => (
          <span>{t('pooling.my_materials.index.table.brand.label')}</span>
        ),
        size: 150,
        enableSorting: false,
        meta: {
          textAlign: 'left',
        },
      }),
      columnHelper.accessor('model', {
        cell: (data: CellContext<MaterialTableRow, string | undefined>) => {
          return data.getValue() || '-'
        },
        header: () => (
          <span>{t('pooling.my_materials.index.table.model.label')}</span>
        ),
        size: 150,
        enableSorting: false,
        meta: {
          textAlign: 'left',
        },
      }),
      columnHelper.accessor('preciseLocation', {
        cell: (data: CellContext<MaterialTableRow, string | undefined>) => {
          const value = data.getValue()
          return value ? (
            <Flex alignItems="center" gap={1.5} color="fg.muted">
              <LuMapPin size={14} aria-hidden />
              <Text as="span" lineClamp={2}>
                {value}
              </Text>
            </Flex>
          ) : (
            '-'
          )
        },
        header: () => (
          <span>{t('pooling.my_materials.index.table.storage.label')}</span>
        ),
        size: 200,
        enableSorting: false,
        meta: {
          textAlign: 'left',
        },
      }),
      columnHelper.display({
        id: 'status',
        cell: ({ row }) => {
          const s = row.original.status
          const tagWrap = (node: ReactNode) => (
            <Box minW="max-content" whiteSpace="nowrap">
              {node}
            </Box>
          )
          if (s === 'paused') {
            return tagWrap(
              <Tag size="sm" colorPalette="orange" variant="solid">
                {t('pooling.my_materials.index.table.status.paused')}
              </Tag>
            )
          }
          if (s === 'published') {
            return tagWrap(
              <Tag size="sm" colorPalette="green" variant="subtle">
                {t('pooling.my_materials.index.table.status.published')}
              </Tag>
            )
          }
          if (s === 'draft') {
            return tagWrap(
              <Tag size="sm" colorPalette="gray" variant="subtle">
                {t('pooling.my_materials.index.table.status.draft')}
              </Tag>
            )
          }
          return <Text as="span">—</Text>
        },
        header: () => (
          <span>{t('pooling.my_materials.index.table.status.label')}</span>
        ),
        size: 200,
        enableSorting: false,
        meta: {
          textAlign: 'left',
        },
      }),
      columnHelper.display({
        id: 'mainOwner',
        cell: ({ row }) => {
          const { mainOwnershipCircle, mainOwnershipUser } = row.original
          if (mainOwnershipCircle) {
            return (
              <Link
                to={generatePath(CommunitiesRoutes.Show, {
                  slug: mainOwnershipCircle.slug,
                })}
              >
                <Text>{mainOwnershipCircle.name}</Text>
              </Link>
            )
          }
          if (mainOwnershipUser) {
            const u = mainOwnershipUser
            return (
              <Link
                to={generatePath(UserRoutes.Profile, {
                  slug: u.slug,
                })}
              >
                <Text>
                  {u.fullname || `${u.firstname ?? ''} ${u.lastname}`.trim()}
                </Text>
              </Link>
            )
          }
          return '-'
        },
        header: () => (
          <span>{t('pooling.my_materials.index.table.mainOwner.label')}</span>
        ),
        size: 200,
        enableSorting: false,
        meta: {
          textAlign: 'left',
        },
      }),
      columnHelper.display({
        id: 'actions',
        header: () => <span />,
        cell: (data) => {
          const node = data.row.original

          return (
            <MaterialContextualButton
              material={node}
              showEditSeeInMenu
              onDeleteSuccess={refetch}
            />
          )
        },
        size: 1,
        enableSorting: false,
        meta: {
          textAlign: 'right',
        },
      }),
    ],
    [t, placeholderImage, placeholderBackdrop]
  )
}
