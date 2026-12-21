import { useLazyQuery, useQuery } from '@apollo/client/react'
import {
  Box,
  Button,
  Icon,
  Input,
  Popover,
  Portal,
  Spinner,
  Text,
} from '@chakra-ui/react'
import * as React from 'react'
import { UseFormRegisterReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuChevronDown } from 'react-icons/lu'

import type {
  MaterialCategorySelectQuery,
  MaterialCategorySelectSearchQuery,
} from '@/graphql/api/generated'
import {
  MaterialCategorySelectDocument,
  MaterialCategorySelectSearchDocument,
} from '@/graphql/api/generated'

const SEARCH_DEBOUNCE_MS = 320
const SEARCH_FIRST = 100

type CategoryNode = {
  id: string
  name: string
  slug: string
  parent?: { id: string; name: string } | null
}

type CategoryRow = {
  node: CategoryNode
  depth: number
  mode: 'tree' | 'flat'
}

function useDebouncedValue(value: string, ms: number): string {
  const [debounced, setDebounced] = React.useState(value)
  React.useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), ms)
    return () => window.clearTimeout(id)
  }, [value, ms])
  return debounced
}

/**
 * Drop categories sharing the same `id` (IRI). The API identifier is the slug,
 * which is not unique-constrained server-side, so the collection can return the
 * same IRI twice — rendering them would collide on React keys.
 */
function dedupeById(nodes: CategoryNode[]): CategoryNode[] {
  const seen = new Set<string>()
  const out: CategoryNode[] = []
  for (const n of nodes) {
    if (seen.has(n.id)) continue
    seen.add(n.id)
    out.push(n)
  }
  return out
}

function normalizeNodes(
  edges:
    | NonNullable<
        NonNullable<MaterialCategorySelectQuery['materialCategories']>['edges']
      >
    | undefined
    | null
): CategoryNode[] {
  return dedupeById(
    (edges ?? [])
      .map((e) => e?.node)
      .filter((n): n is NonNullable<typeof n> => Boolean(n))
      .map((n) => ({
        id: n.id,
        name: n.name,
        slug: n.slug,
        parent: n.parent ?? undefined,
      }))
  )
}

function normalizeSearchNodes(
  edges:
    | NonNullable<
        NonNullable<
          MaterialCategorySelectSearchQuery['searchMaterialCategories']
        >['edges']
      >
    | undefined
): CategoryNode[] {
  return dedupeById(
    (edges ?? [])
      .map((e) => e?.node)
      .filter((n): n is NonNullable<typeof n> => Boolean(n))
      .map((n) => ({
        id: n.id,
        name: n.name,
        slug: n.slug,
        parent: n.parent ?? undefined,
      }))
  )
}

function shortPath(n: CategoryNode): string {
  if (!n.parent) return n.name
  return `${n.parent.name} > ${n.name}`
}

function buildPathMap(nodes: CategoryNode[]): Map<string, string> {
  const byId = new Map(nodes.map((x) => [x.id, x]))
  const cache = new Map<string, string>()

  const pathOf = (id: string): string => {
    const hit = cache.get(id)
    if (hit !== undefined) return hit
    const n = byId.get(id)
    if (!n) {
      cache.set(id, '')
      return ''
    }
    if (!n.parent) {
      cache.set(id, n.name)
      return n.name
    }
    const prefix = pathOf(n.parent.id)
    const s = prefix ? `${prefix} > ${n.name}` : n.name
    cache.set(id, s)
    return s
  }

  for (const n of nodes) pathOf(n.id)
  return cache
}

function buildChildrenMap(
  nodes: CategoryNode[],
  idSet: Set<string>
): Map<string | null, CategoryNode[]> {
  const m = new Map<string | null, CategoryNode[]>()
  for (const n of nodes) {
    const pid = n.parent && idSet.has(n.parent.id) ? n.parent.id : null
    const list = m.get(pid) ?? []
    list.push(n)
    m.set(pid, list)
  }
  for (const list of m.values()) {
    list.sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    )
  }
  return m
}

function flattenTree(
  childrenMap: Map<string | null, CategoryNode[]>,
  parentId: string | null = null,
  depth = 0
): Array<{ node: CategoryNode; depth: number }> {
  const children = childrenMap.get(parentId) ?? []
  const out: Array<{ node: CategoryNode; depth: number }> = []
  for (const c of children) {
    out.push({ node: c, depth })
    out.push(...flattenTree(childrenMap, c.id, depth + 1))
  }
  return out
}

type CategorySelectRhfProps = {
  register: UseFormRegisterReturn
  value?: never
  onValueChange?: never
  emptyOptionLabel?: never
}

export type CategorySelectControlledProps = {
  register?: undefined
  value: string
  onValueChange: (categoryId: string) => void
  emptyOptionLabel: string
}

export type CategorySelectProps =
  | CategorySelectRhfProps
  | CategorySelectControlledProps

export const CategorySelect = (props: CategorySelectProps) => {
  const { t } = useTranslation()
  const [filter, setFilter] = React.useState('')
  const [rhfSnapshot, setRhfSnapshot] = React.useState('')

  const trimmedFilter = filter.trim()
  const debouncedQ = useDebouncedValue(trimmedFilter, SEARCH_DEBOUNCE_MS)

  const { loading, error, data } = useQuery(MaterialCategorySelectDocument, {
    variables: { first: 100 },
  })

  const [
    runSearch,
    { data: searchData, loading: searchLoading, error: searchError },
  ] = useLazyQuery(MaterialCategorySelectSearchDocument, {
    fetchPolicy: 'network-only',
  })

  React.useEffect(() => {
    if (!debouncedQ) return
    void runSearch({ variables: { q: debouncedQ, first: SEARCH_FIRST } })
  }, [debouncedQ, runSearch])

  const nodes = React.useMemo(
    () => normalizeNodes(data?.materialCategories?.edges),
    [data?.materialCategories?.edges]
  )

  const searchNodes = React.useMemo(() => {
    if (!debouncedQ) return []
    return normalizeSearchNodes(searchData?.searchMaterialCategories?.edges)
  }, [debouncedQ, searchData?.searchMaterialCategories?.edges])

  const searchHitsLabelRef = React.useRef<Map<string, string>>(new Map())
  React.useEffect(() => {
    for (const n of searchNodes) {
      searchHitsLabelRef.current.set(n.id, n.name)
    }
  }, [searchNodes])

  const idSet = React.useMemo(() => new Set(nodes.map((n) => n.id)), [nodes])

  const pathMap = React.useMemo(() => buildPathMap(nodes), [nodes])

  const childrenMap = React.useMemo(
    () => buildChildrenMap(nodes, idSet),
    [nodes, idSet]
  )

  const isSearchActive = debouncedQ.length > 0
  const searchDebouncePending =
    trimmedFilter.length > 0 && trimmedFilter !== debouncedQ
  const showSearchListLoader =
    trimmedFilter.length > 0 && (searchDebouncePending || searchLoading)

  const rows: CategoryRow[] = React.useMemo(() => {
    if (!isSearchActive) {
      return flattenTree(childrenMap).map((r) => ({
        ...r,
        mode: 'tree' as const,
      }))
    }
    return [...searchNodes]
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
      )
      .map((node) => ({
        node,
        depth: 0,
        mode: 'flat' as const,
      }))
  }, [isSearchActive, searchNodes, childrenMap])

  const selectRef = React.useRef<HTMLSelectElement>(null)

  React.useLayoutEffect(() => {
    if (!('register' in props && props.register)) return
    const el = selectRef.current
    if (el) setRhfSnapshot(el.value)
  }, [nodes, loading])

  const pickCategory = React.useCallback(
    (id: string, popover: { setOpen: (open: boolean) => void }) => {
      if ('register' in props && props.register) {
        const el = selectRef.current
        const { onChange, name } = props.register
        if (el) {
          el.value = id
          onChange({
            target: el,
            currentTarget: el,
          } as React.ChangeEvent<HTMLSelectElement>)
        } else {
          onChange({
            target: { name, value: id },
          } as React.ChangeEvent<HTMLSelectElement>)
        }
        setRhfSnapshot(id)
      } else {
        props.onValueChange(id)
      }
      popover.setOpen(false)
      setFilter('')
    },
    [props]
  )

  const clearSelection = React.useCallback(
    (popover: { setOpen: (open: boolean) => void }) => {
      if ('register' in props && props.register) return
      ;(props as CategorySelectControlledProps).onValueChange('')
      popover.setOpen(false)
      setFilter('')
    },
    [props]
  )

  if (error) {
    return (
      <Text fontSize="sm" color="fg.muted">
        {t('global:error')}
      </Text>
    )
  }

  const renderRow = (
    row: CategoryRow,
    popover: { setOpen: (open: boolean) => void },
    selectedId: string
  ) => {
    const { node, depth, mode } = row
    const treePath = pathMap.get(node.id) ?? node.name
    const path = mode === 'flat' ? shortPath(node) : treePath
    const pad = depth > 0 && mode === 'tree' ? depth * 14 : 0
    const isSel = selectedId === node.id
    const showPathSubtitle = mode === 'flat' && shortPath(node) !== node.name

    return (
      <Box
        key={node.id}
        role="option"
        aria-selected={isSel}
        py="1.5"
        px="2"
        ps={`calc(8px + ${pad}px)`}
        cursor="pointer"
        borderRadius="sm"
        bg={isSel ? 'bg.muted' : 'transparent'}
        _hover={{ bg: 'bg.muted' }}
        onClick={() => pickCategory(node.id, popover)}
      >
        <Text fontSize="sm" fontWeight="medium">
          {node.name}
        </Text>
        {showPathSubtitle ? (
          <Text fontSize="xs" color="fg.muted" lineClamp={2}>
            {path}
          </Text>
        ) : null}
      </Box>
    )
  }

  const listContent = (
    popover: { setOpen: (open: boolean) => void },
    selectedId: string
  ) => (
    <>
      <Box px="1" pb="2">
        <Input
          size="sm"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label={t('admin:materials.filters.category_name.searchFilter')}
          placeholder={t('admin:materials.filters.category_name.searchFilter')}
          onPointerDown={(e) => e.stopPropagation()}
        />
      </Box>
      <Box maxH="min(320px, 45vh)" overflowY="auto">
        {'register' in props && props.register ? null : (
          <Box
            py="1.5"
            px="2"
            cursor="pointer"
            borderRadius="sm"
            _hover={{ bg: 'bg.muted' }}
            onClick={() => clearSelection(popover)}
          >
            <Text fontSize="sm" color="fg.muted">
              {props.emptyOptionLabel}
            </Text>
          </Box>
        )}
        {trimmedFilter.length > 0 && searchError ? (
          <Box px="2" py="3">
            <Text fontSize="sm" color="fg.muted">
              {t('global:error')}
            </Text>
          </Box>
        ) : showSearchListLoader ? (
          <Box display="flex" justifyContent="center" py="8">
            <Spinner size="sm" color="fg.muted" />
          </Box>
        ) : trimmedFilter.length > 0 && isSearchActive && rows.length === 0 ? (
          <Box px="2" py="3">
            <Text fontSize="sm" color="fg.muted">
              {t('admin:materials.filters.category_name.searchNoResults')}
            </Text>
          </Box>
        ) : (
          rows.map((row) => renderRow(row, popover, selectedId))
        )}
      </Box>
    </>
  )

  const triggerLabel = (selectedId: string) => {
    if (!selectedId) {
      if ('register' in props && props.register) {
        return t('global:select')
      }
      return props.emptyOptionLabel
    }
    const fromTree = nodes.find((x) => x.id === selectedId)?.name
    const fromSearchHits = searchHitsLabelRef.current.get(selectedId)
    const fromPath = pathMap.get(selectedId)
    return fromTree ?? fromSearchHits ?? fromPath ?? selectedId
  }

  const listLoading = loading
  const triggerLoading = listLoading

  const popoverUi = (selectedIdForTrigger: string) => (
    <Popover.Root
      positioning={{ sameWidth: true, placement: 'bottom-start' }}
      onOpenChange={(e) => {
        if (!e.open) setFilter('')
      }}
    >
      <Popover.Context>
        {(popover) => (
          <>
            <Popover.Trigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                width="100%"
                justifyContent="space-between"
                fontWeight="normal"
                disabled={triggerLoading}
                opacity={triggerLoading ? 0.6 : 1}
              >
                <Text as="span" truncate textAlign="start" flex="1" me="2">
                  {triggerLabel(selectedIdForTrigger)}
                </Text>
                <Icon as={LuChevronDown} boxSize="4" flexShrink={0} />
              </Button>
            </Popover.Trigger>
            <Portal>
              <Popover.Positioner zIndex="popover">
                <Popover.Content p="2" maxW="100vw">
                  {listContent(popover, selectedIdForTrigger)}
                </Popover.Content>
              </Popover.Positioner>
            </Portal>
          </>
        )}
      </Popover.Context>
    </Popover.Root>
  )

  if ('register' in props && props.register) {
    const { ref: rhfRef, ...regRest } = props.register
    const setSelectRef = (el: HTMLSelectElement | null) => {
      selectRef.current = el
      rhfRef(el)
    }

    return (
      <Box position="relative" width="100%">
        {popoverUi(rhfSnapshot)}
        <select
          ref={setSelectRef}
          {...regRest}
          style={{
            position: 'absolute',
            width: '1px',
            height: '1px',
            padding: 0,
            margin: '-1px',
            overflow: 'hidden',
            clipPath: 'inset(50%)',
            whiteSpace: 'nowrap',
            borderWidth: 0,
            pointerEvents: 'none',
          }}
          tabIndex={-1}
          aria-hidden
        >
          {!loading &&
            nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {pathMap.get(n.id) ?? n.name}
              </option>
            ))}
        </select>
      </Box>
    )
  }

  const { value } = props
  return popoverUi(value)
}
