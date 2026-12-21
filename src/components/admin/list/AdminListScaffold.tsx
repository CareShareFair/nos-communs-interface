import { useAssistantListContext } from '@/components/admin/assistant/useAssistantListContext'
import { Box, Container, HStack, Stack, Text } from '@chakra-ui/react'
import { type ReactNode, type RefObject, useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { Meta } from '@/components/atoms/Meta/Meta'
import { AdminPageHeader } from '@/components/molecules/Admin/Header'

import type { ListEntityConfig } from './core/entityConfig'
import { pageBeyondLast } from './core/pagination'
import { type ListExporter, ListExportButton } from './export/ListExportButton'
import { FilterChips } from './FilterChips'
import { IgnoredNotice } from './IgnoredNotice'
import { ListPagination } from './ListPagination'
import { ListToolbar } from './ListToolbar'
import { QuickFilters } from './QuickFilters'
import { StatusTiles } from './StatusTiles'
import { ADMIN_LIST_COUNT_TRANSPORT } from './useAdminListCounts'
import { ListCountContext } from './useListCount'
import { ListValueContext, type ListValueTransport } from './useListValues'
import type { ListUrlActions, ListUrlState } from './useListUrlState'
import { SavedViewsBar } from './views/SavedViewsBar'

const NO_VALUES: ListValueTransport = { useLabels: () => ({}) }

export interface AdminListScaffoldProps<Row> {
  config: ListEntityConfig<Row>
  state: ListUrlState
  actions: ListUrlActions
  /** The page's title, in its header and the browser tab. */
  title: string
  /** Buttons of the header (« Créer un réseau »). */
  headerActions?: ReactNode
  /** The total of the spec on screen; undefined while it loads. */
  totalCount: number | undefined
  /** The total of the rows shown (current or previous spec): what the pager counts. */
  shownTotal: number
  /** « 12 résultats », read politely when it changes. */
  resultsText: string
  /** A line under the count when the list is grouped. */
  groupHint?: string
  exporter: ListExporter
  addFilterRef: RefObject<HTMLButtonElement | null>
  searchRef: RefObject<HTMLInputElement | null>
  /** Id of the text explaining Shift + click, which the sort buttons point at. */
  sortHintId: string
  pageSize: number
  onPageSizeChange: (pageSize: number) => void
  /** Names the values of looked-up fields in chips (communities of a user). */
  valueTransport?: ListValueTransport
  /** A view was opened: the caller drops what belonged to the previous list. */
  onNavigateView?: () => void
  /** Room under the pager for what floats over the page's bottom (a selection bar). */
  bottomRoom?: boolean
  /** Holds the results: the row keys look for the rows' buttons inside. */
  resultsRef: RefObject<HTMLDivElement | null>
  /** The results: the table, its preview, or what the server answered instead. */
  children: ReactNode
  /** Rendered after the page's content (dialogs, a selection bar). */
  after?: ReactNode
}

/**
 * The frame of an admin list on the list engine: header, saved views, search and filters,
 * tiles, quick filters, chips, what the URL asked for and is not applied, the count, the
 * results and the pager. Everything that says which rows are shown lives in the URL
 * (`useListUrlState`); counts and facets are asked through the admin list transport.
 */
export function AdminListScaffold<Row>({
  config,
  state,
  actions,
  title,
  headerActions,
  totalCount,
  shownTotal,
  resultsText,
  groupHint,
  exporter,
  addFilterRef,
  searchRef,
  sortHintId,
  pageSize,
  onPageSizeChange,
  valueTransport = NO_VALUES,
  onNavigateView,
  bottomRoom = false,
  resultsRef,
  children,
  after,
}: AdminListScaffoldProps<Row>) {
  const { t } = useTranslation()
  const { spec, page } = state
  // The assistant panel reads the list on screen and can apply a view to it.
  useAssistantListContext(spec, actions.setSpec, state.peek)

  // A page beyond the last one (an old link, a row action that shrank the list) shows the
  // last page instead of an empty one, without a new history entry.
  const lastPage =
    totalCount === undefined ? null : pageBeyondLast(page, totalCount, pageSize)
  const { setPage } = actions
  useEffect(() => {
    if (lastPage !== null) setPage(lastPage, { history: 'replace' })
  }, [lastPage, setPage])

  const focusAddFilter = useCallback(
    // The chip that had focus is gone: hand it to "+ Filtre" once the chips re-rendered.
    () => setTimeout(() => addFilterRef.current?.focus(), 0),
    [addFilterRef]
  )

  return (
    <ListCountContext.Provider value={ADMIN_LIST_COUNT_TRANSPORT}>
      <ListValueContext.Provider value={valueTransport}>
        <Meta title={title} />
        <AdminPageHeader
          title={title}
          badge={
            totalCount === undefined
              ? undefined
              : { text: resultsText, colorPalette: 'blue' }
          }
          actions={headerActions}
        />

        <Container maxW="full" pt="6" pb={bottomRoom ? '28' : '6'}>
          <Stack gap="4">
            <SavedViewsBar
              config={config}
              state={state}
              actions={actions}
              onNavigate={onNavigateView}
            />
            <ListToolbar
              config={config}
              spec={spec}
              onSpecChange={actions.setSpec}
              addFilterRef={addFilterRef}
              searchRef={searchRef}
            >
              <ListExportButton exporter={exporter} />
            </ListToolbar>
            {config.tiles && (
              <StatusTiles
                group={config.tiles}
                spec={spec}
                onSpecChange={actions.setSpec}
              />
            )}
            <QuickFilters
              presets={config.quickFilters}
              spec={spec}
              onSpecChange={actions.setSpec}
            />
            <FilterChips
              config={config}
              spec={spec}
              onSpecChange={actions.setSpec}
              onFocusAfterRemoval={focusAddFilter}
            />
            <IgnoredNotice
              ignored={state.ignored}
              onDrop={actions.dropIgnored}
            />

            <HStack justify="space-between" gap="4" wrap="wrap">
              <Text aria-live="polite" fontSize="sm" color="fg.muted">
                {resultsText}
              </Text>
              <Text id={sortHintId} fontSize="xs" color="fg.muted">
                {t('admin:list.sort.hint')}
              </Text>
            </HStack>
            {groupHint && (
              <Text fontSize="xs" color="fg.muted">
                {groupHint}
              </Text>
            )}

            <Box ref={resultsRef}>{children}</Box>

            {shownTotal > 0 && (
              <ListPagination
                page={page}
                total={shownTotal}
                pageSize={pageSize}
                pageSizes={config.pageSizes}
                onPageChange={actions.setPage}
                onPageSizeChange={(size) => {
                  onPageSizeChange(size)
                  actions.setPage(1)
                }}
              />
            )}
          </Stack>
        </Container>
        {after}
      </ListValueContext.Provider>
    </ListCountContext.Provider>
  )
}
