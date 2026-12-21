'use client'

import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  HStack,
  Icon,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuBuilding2,
  LuCheck,
  LuChevronDown,
  LuChevronRight,
  LuLandmark,
  LuMinus,
  LuPlus,
} from 'react-icons/lu'

import {
  type ChildCollectivitiesResult,
  type ChildCollectivityCandidate,
  toggleBranchWithHierarchy,
  toggleChildWithHierarchy,
} from './childCollectivities'

interface ChildCollectivitiesTreeSelectorProps {
  result: ChildCollectivitiesResult | null
  loading: boolean
  selected: ChildCollectivityCandidate[]
  onSelectedChange: (next: ChildCollectivityCandidate[]) => void
  helperText?: string
  compact?: boolean
}

/**
 * Ergonomic multi-level selector for attached local authorities:
 * - Single-level parents (EPCI/métropole): compact 2-column grid + 1-click "Select all".
 * - Multi-level parents (Département: 2 levels, Région: 3 levels):
 *   collapsible tree (closed by default) with 1-click "Select all", per-branch "+ Tout"
 *   actions, and live search.
 */
export const ChildCollectivitiesTreeSelector = ({
  result,
  loading,
  selected,
  onSelectedChange,
  helperText,
  compact = false,
}: ChildCollectivitiesTreeSelectorProps) => {
  const { t } = useTranslation()
  const [filter, setFilter] = useState('')
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set())

  const allItems = useMemo(() => result?.items ?? [], [result?.items])

  // Reset expanded branches when the parent territory changes.
  useEffect(() => {
    setExpandedKeys(new Set())
  }, [result?.parentLevel, result?.items.length])

  const selectedKeys = useMemo(
    () => new Set(selected.map((c) => c.key)),
    [selected]
  )

  const childrenByParent = useMemo(() => {
    const map = new Map<string, ChildCollectivityCandidate[]>()
    for (const item of allItems) {
      if (item.parentKey) {
        const list = map.get(item.parentKey) ?? []
        list.push(item)
        map.set(item.parentKey, list)
      }
    }
    return map
  }, [allItems])

  const rootItems = useMemo(() => {
    const allKeys = new Set(allItems.map((i) => i.key))
    return allItems.filter((i) => !i.parentKey || !allKeys.has(i.parentKey))
  }, [allItems])

  const normalizedQuery = filter.trim().toLowerCase()

  const matchesItem = (item: ChildCollectivityCandidate): boolean => {
    if (!normalizedQuery) return true
    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      Boolean(item.postalCode && item.postalCode.includes(normalizedQuery))
    )
  }

  // Precompute which keys match or have matching descendants when searching.
  const visibleKeys = useMemo(() => {
    if (!normalizedQuery) return null
    const visible = new Set<string>()
    const visit = (item: ChildCollectivityCandidate): boolean => {
      const kids = childrenByParent.get(item.key) ?? []
      let anyChildMatches = false
      for (const kid of kids) {
        if (visit(kid)) anyChildMatches = true
      }
      const selfMatches =
        item.name.toLowerCase().includes(normalizedQuery) ||
        Boolean(item.postalCode && item.postalCode.includes(normalizedQuery))
      if (selfMatches || anyChildMatches) {
        visible.add(item.key)
        return true
      }
      return false
    }
    for (const root of rootItems) {
      visit(root)
    }
    return visible
  }, [normalizedQuery, childrenByParent, rootItems])

  // Precompute descendant counts (total & selected) for each node.
  const descendantStats = useMemo(() => {
    const stats = new Map<string, { total: number; selected: number }>()
    const compute = (key: string): { total: number; selected: number } => {
      const cached = stats.get(key)
      if (cached) return cached
      const kids = childrenByParent.get(key) ?? []
      let total = 0
      let selectedCount = 0
      for (const kid of kids) {
        total += 1
        if (selectedKeys.has(kid.key)) selectedCount += 1
        const sub = compute(kid.key)
        total += sub.total
        selectedCount += sub.selected
      }
      const res = { total, selected: selectedCount }
      stats.set(key, res)
      return res
    }
    for (const item of allItems) {
      compute(item.key)
    }
    return stats
  }, [allItems, childrenByParent, selectedKeys])

  if (!loading && allItems.length === 0) {
    return null
  }

  const allSelected =
    allItems.length > 0 && selected.length === allItems.length
  const isTreeMode = (result?.maxDepth ?? 1) > 1

  const toggleExpand = (key: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const renderTreeNode = (
    item: ChildCollectivityCandidate,
    level: number
  ): React.ReactNode => {
    if (visibleKeys && !visibleKeys.has(item.key)) {
      return null
    }
    const kids = childrenByParent.get(item.key) ?? []
    const hasKids = kids.length > 0
    const isExpanded = Boolean(normalizedQuery) || expandedKeys.has(item.key)
    const active = selectedKeys.has(item.key)
    const stats = descendantStats.get(item.key) ?? { total: 0, selected: 0 }
    const allBranchSelected =
      hasKids && stats.total > 0 && stats.selected === stats.total

    return (
      <Box key={item.key}>
        <HStack
          gap="1.5"
          pl={`${level * 18}px`}
          py="1"
          align="center"
          w="full"
        >
          {hasKids ? (
            <chakra.button
              type="button"
              w="6"
              h="6"
              rounded="md"
              display="flex"
              alignItems="center"
              justifyContent="center"
              color="fg.muted"
              cursor="pointer"
              flexShrink={0}
              _hover={{ bg: 'bg.panel', color: 'fg' }}
              onClick={() => toggleExpand(item.key)}
              aria-label={isExpanded ? 'Collapse' : 'Expand'}
            >
              <Icon
                as={isExpanded ? LuChevronDown : LuChevronRight}
                boxSize="3.5"
              />
            </chakra.button>
          ) : (
            <Box w="6" flexShrink={0} />
          )}

          <chakra.button
            type="button"
            flex="1"
            minW="0"
            textAlign="left"
            px="2.5"
            py="1.5"
            rounded="lg"
            borderWidth={active ? '1.5px' : '1px'}
            borderColor={active ? 'pink.500' : 'border'}
            bg={active ? 'bg.panel' : 'transparent'}
            cursor="pointer"
            _hover={{ borderColor: 'pink.400', bg: 'bg.panel' }}
            onClick={() =>
              onSelectedChange(
                toggleChildWithHierarchy(selected, item, allItems)
              )
            }
          >
            <HStack justify="space-between" gap="2">
              <HStack gap="1.5" minW="0">
                <Icon
                  as={active ? LuCheck : LuBuilding2}
                  color={active ? 'pink.500' : 'fg.muted'}
                  boxSize="3.5"
                  flexShrink={0}
                />
                <Text
                  fontSize="xs"
                  fontWeight={level === 0 ? 'semibold' : 'medium'}
                  truncate
                >
                  {item.name}
                </Text>
              </HStack>

              <HStack gap="1.5" flexShrink={0}>
                {hasKids && (
                  <Badge
                    size="xs"
                    variant="subtle"
                    colorPalette={stats.selected > 0 ? 'pink' : 'gray'}
                    rounded="full"
                  >
                    {stats.selected}/{stats.total}
                  </Badge>
                )}
                {!hasKids && item.postalCode && (
                  <Text
                    fontSize="2xs"
                    color="fg.muted"
                    fontVariantNumeric="tabular-nums"
                  >
                    {item.postalCode}
                  </Text>
                )}
              </HStack>
            </HStack>
          </chakra.button>

          {hasKids && (
            <Button
              type="button"
              size="2xs"
              variant={allBranchSelected ? 'outline' : 'subtle'}
              colorPalette="pink"
              rounded="full"
              flexShrink={0}
              onClick={() =>
                onSelectedChange(
                  toggleBranchWithHierarchy(selected, item.key, allItems)
                )
              }
            >
              <Icon as={allBranchSelected ? LuMinus : LuPlus} boxSize="3" />
              {allBranchSelected
                ? t(
                    'networks.wizard.composition.childCollectivities.tree.removeBranch'
                  )
                : t(
                    'networks.wizard.composition.childCollectivities.tree.addBranch'
                  )}
            </Button>
          )}
        </HStack>

        {hasKids && isExpanded && (
          <Stack gap="0">{kids.map((kid) => renderTreeNode(kid, level + 1))}</Stack>
        )}
      </Box>
    )
  }

  return (
    <Stack
      gap="3"
      p={compact ? '4' : { base: 4, md: 5 }}
      rounded="2xl"
      borderWidth="1px"
      borderColor="border"
      bg="bg.subtle"
    >
      {/* Header */}
      <Flex justify="space-between" align="center" wrap="wrap" gap="2">
        <HStack gap="2">
          <Icon
            as={LuLandmark}
            color="pink.500"
            boxSize={compact ? '4' : '5'}
          />
          <Text fontWeight="bold" textStyle={compact ? 'sm' : 'md'}>
            {t('networks.wizard.composition.childCollectivities.title')}
          </Text>
          {allItems.length > 0 && (
            <Badge colorPalette="pink" variant="subtle" rounded="full">
              {selected.length} / {allItems.length}
            </Badge>
          )}
        </HStack>

        {allItems.length > 0 && (
          <Button
            type="button"
            size={compact ? 'xs' : 'sm'}
            rounded="full"
            colorPalette="pink"
            variant={allSelected ? 'outline' : 'solid'}
            onClick={() => onSelectedChange(allSelected ? [] : allItems)}
          >
            {allSelected
              ? t('networks.wizard.composition.childCollectivities.deselectAll')
              : t('networks.wizard.composition.childCollectivities.selectAll', {
                  count: allItems.length,
                })}
          </Button>
        )}
      </Flex>

      {helperText && (
        <Text fontSize="sm" color="fg.muted">
          {helperText}
        </Text>
      )}

      {loading ? (
        <HStack py="4" justify="center" gap="2">
          <Spinner size="sm" />
          <Text textStyle="xs" color="fg.muted">
            {t('networks.wizard.composition.childCollectivities.loading')}
          </Text>
        </HStack>
      ) : (
        <Stack gap="2.5">
          {allItems.length > 8 && (
            <Input
              size="sm"
              bg="bg.panel"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={t(
                'networks.wizard.composition.childCollectivities.filterPlaceholder'
              )}
            />
          )}

          {isTreeMode ? (
            <Box maxH="280px" overflowY="auto" pr="1">
              <Stack gap="0.5">
                {rootItems.map((root) => renderTreeNode(root, 0))}
              </Stack>
            </Box>
          ) : (
            <Box maxH="220px" overflowY="auto" pr="1">
              <SimpleGrid columns={{ base: 1, sm: 2 }} gap="1.5">
                {allItems.filter(matchesItem).map((item) => {
                  const active = selectedKeys.has(item.key)
                  return (
                    <chakra.button
                      key={item.key}
                      type="button"
                      textAlign="left"
                      onClick={() =>
                        onSelectedChange(
                          toggleChildWithHierarchy(selected, item, allItems)
                        )
                      }
                      px="3"
                      py="1.5"
                      rounded="lg"
                      borderWidth={active ? '2px' : '1px'}
                      borderColor={active ? 'pink.500' : 'border'}
                      bg={active ? 'bg.panel' : 'transparent'}
                      cursor="pointer"
                      _hover={{ borderColor: 'pink.400', bg: 'bg.panel' }}
                    >
                      <HStack justify="space-between" gap="2">
                        <HStack gap="1.5" minW="0">
                          <Icon
                            as={active ? LuCheck : LuBuilding2}
                            color={active ? 'pink.500' : 'fg.muted'}
                            boxSize="3.5"
                            flexShrink={0}
                          />
                          <Text fontSize="xs" fontWeight="medium" truncate>
                            {item.name}
                          </Text>
                        </HStack>
                        {item.postalCode && (
                          <Text
                            fontSize="2xs"
                            color="fg.muted"
                            flexShrink={0}
                            fontVariantNumeric="tabular-nums"
                          >
                            {item.postalCode}
                          </Text>
                        )}
                      </HStack>
                    </chakra.button>
                  )
                })}
              </SimpleGrid>
            </Box>
          )}
        </Stack>
      )}
    </Stack>
  )
}

