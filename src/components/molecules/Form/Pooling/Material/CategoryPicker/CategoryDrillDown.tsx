import { Box, chakra, Flex, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuChevronRight, LuEllipsis } from 'react-icons/lu'

import {
  BreadcrumbCurrentLink,
  BreadcrumbLink,
  BreadcrumbRoot,
} from '@/components/ui/breadcrumb'
import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/menu'
import { CategoryHelpButton } from '@/nosCommuns/CategoryHelpButton'

import { CategoryMonogram } from './CategoryMonogram'
import { CategoryToggleButton } from './CategoryToggleButton'
import { type CategoryNode } from './categoryTreeUtils'
import { type CategoryBreadcrumbItem } from './useCategoryPicker'

/** Above this depth the middle levels collapse into an ellipsis menu */
const MAX_TAIL_CRUMBS = 2

/**
 * Depth-proof breadcrumb: always shows the root and the last levels; any
 * intermediate level collapses into a clickable ellipsis menu, so an
 * arbitrarily deep tree never overflows the panel. Long names truncate and
 * the list wraps as a last resort.
 */
const CategoryBreadcrumb = ({
  breadcrumb,
  onGoToCrumb,
}: {
  breadcrumb: CategoryBreadcrumbItem[]
  onGoToCrumb: (id: string | null) => void
}) => {
  const { t } = useTranslation()

  const labelOf = (item: CategoryBreadcrumbItem) =>
    item.name ?? t('pooling.form.categories.breadcrumb.root')

  // breadcrumb[0] is always the root; collapse when root + hidden + tail exceeds display budget
  const isCollapsed = breadcrumb.length > MAX_TAIL_CRUMBS + 2
  const hiddenItems = isCollapsed ? breadcrumb.slice(1, -MAX_TAIL_CRUMBS) : []
  const tailItems = isCollapsed
    ? breadcrumb.slice(-MAX_TAIL_CRUMBS)
    : breadcrumb.slice(1)

  const renderCrumb = (item: CategoryBreadcrumbItem, isLast: boolean) =>
    isLast ? (
      <BreadcrumbCurrentLink
        key={item.id ?? 'root'}
        fontWeight="bold"
        display="inline-block"
        maxW="10rem"
        truncate
      >
        {labelOf(item)}
      </BreadcrumbCurrentLink>
    ) : (
      <BreadcrumbLink
        key={item.id ?? 'root'}
        as="button"
        type="button"
        cursor="pointer"
        display="inline-block"
        maxW="10rem"
        truncate
        onClick={() => onGoToCrumb(item.id)}
      >
        {labelOf(item)}
      </BreadcrumbLink>
    )

  return (
    <BreadcrumbRoot
      size="sm"
      marginY={2}
      separator={<LuChevronRight size={12} />}
      css={{ '& ol': { flexWrap: 'wrap', rowGap: '0.25rem' } }}
    >
      {renderCrumb(breadcrumb[0], breadcrumb.length === 1)}
      {isCollapsed && (
        <MenuRoot
          key="hidden-levels"
          positioning={{ placement: 'bottom-start' }}
        >
          <MenuTrigger asChild>
            <chakra.button
              type="button"
              cursor="pointer"
              display="inline-flex"
              alignItems="center"
              px={1}
              rounded="sm"
              color="fg.muted"
              _hover={{ bg: 'bg.muted' }}
              aria-label={t('pooling.form.categories.breadcrumb.showLevels', {
                count: hiddenItems.length,
              })}
            >
              <LuEllipsis size={14} />
            </chakra.button>
          </MenuTrigger>
          <MenuContent>
            {hiddenItems.map((item) => (
              <MenuItem
                key={item.id ?? 'root'}
                value={item.id ?? 'root'}
                cursor="pointer"
                onClick={() => onGoToCrumb(item.id)}
              >
                {labelOf(item)}
              </MenuItem>
            ))}
          </MenuContent>
        </MenuRoot>
      )}
      {tailItems.map((item, index) =>
        renderCrumb(item, index === tailItems.length - 1)
      )}
    </BreadcrumbRoot>
  )
}

export const CategoryDrillDown = ({
  breadcrumb,
  rows,
  selectedIds,
  onDrillInto,
  onGoToCrumb,
  onToggle,
  descriptions,
}: {
  breadcrumb: CategoryBreadcrumbItem[]
  rows: Array<{ node: CategoryNode; childrenCount: number }>
  selectedIds: string[]
  onDrillInto: (id: string) => void
  onGoToCrumb: (id: string | null) => void
  onToggle: (id: string) => void
  /** Nos Communs : descriptions des catégories, pour le « ? » */
  descriptions?: Map<string, string>
}) => {
  const { t } = useTranslation()

  return (
    <Box
      borderWidth="1px"
      borderColor="border"
      rounded="lg"
      overflow="hidden"
      w="100%"
    >
      <Box px={3} py={1} borderBottomWidth="1px" borderColor="border.muted">
        <CategoryBreadcrumb breadcrumb={breadcrumb} onGoToCrumb={onGoToCrumb} />
      </Box>
      <Box maxH={{ base: '50vh', md: '300px' }} overflowY="auto" p={1.5}>
        {rows.map(({ node, childrenCount }) => {
          const hasChildren = childrenCount > 0
          const selected = selectedIds.includes(node.id)
          return (
            // The row zone and the toggle are SIBLING buttons: nesting a
            // button inside a button is invalid HTML and breaks keyboard use.
            <Flex
              key={node.id}
              align="center"
              gap={1}
              pe={1}
              rounded="md"
              _hover={{ bg: 'bg.muted' }}
            >
              <chakra.button
                type="button"
                onClick={() =>
                  hasChildren ? onDrillInto(node.id) : onToggle(node.id)
                }
                display="flex"
                alignItems="center"
                gap={3}
                flex={1}
                minW={0}
                textAlign="left"
                px={2}
                py={2}
                minH="44px"
                cursor="pointer"
              >
                <CategoryMonogram
                  name={node.name}
                  seed={node.slug}
                  size="30px"
                />
                <Box flex={1} minW={0}>
                  {/* Nos Communs : nom sur 2 lignes plutôt que coupé (« Électron… »). */}
                  <Text fontSize="sm" fontWeight="medium" lineClamp={2}>
                    {node.name}
                  </Text>
                  {hasChildren && (
                    <Text fontSize="xs" color="fg.muted">
                      {t('pooling.form.categories.subcategoriesCount', {
                        count: childrenCount,
                      })}
                    </Text>
                  )}
                </Box>
                {hasChildren && (
                  <Box color="fg.muted" flexShrink={0} aria-hidden>
                    <LuChevronRight />
                  </Box>
                )}
              </chakra.button>
              {descriptions?.get(node.id) && (
                <CategoryHelpButton
                  name={node.name}
                  description={descriptions.get(node.id) as string}
                />
              )}
              <CategoryToggleButton
                selected={selected}
                onToggle={() => onToggle(node.id)}
              />
            </Flex>
          )
        })}
      </Box>
    </Box>
  )
}
