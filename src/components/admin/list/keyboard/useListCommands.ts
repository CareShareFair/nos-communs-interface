import { type RefObject, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuChevronLeft,
  LuChevronRight,
  LuDownload,
  LuEraser,
  LuEye,
  LuFilter,
  LuGroup,
  LuLayoutList,
  LuSearch,
  LuSquareX,
  LuUngroup,
} from 'react-icons/lu'

import { type Command, useRegisterCommands } from '@/services/commands'

import { fieldOf, type ListEntityConfig } from '../core/entityConfig'
import { groupableFields } from '../core/grouping'
import type { ListExporter } from '../export/ListExportButton'
import type { ListSelectionApi } from '../selection/useListSelection'
import type { ListUrlActions, ListUrlState } from '../useListUrlState'
import { useSavedViews } from '../views/useSavedViews'

const noop = () => undefined

export interface ListCommandsOptions<Row> {
  config: ListEntityConfig<Row>
  state: ListUrlState
  actions: ListUrlActions
  /** The list's selection; a list without check boxes has none. */
  selection?: ListSelectionApi
  /** The number of the last page (1 when the list fits on one). */
  pageCount: number
  addFilterRef: RefObject<HTMLButtonElement | null>
  searchRef: RefObject<HTMLInputElement | null>
  exporter: ListExporter
}

/**
 * What the toolbar of an admin list does, as palette commands derived from its configuration:
 * open a view (1…9), search (/), add a filter (f, or Ctrl+Maj+F), clear the filters, show the
 * demo rows, group by a field, export, change page ([ and ]), clear the selection.
 */
export function useListCommands<Row>({
  config,
  state,
  actions,
  selection,
  pageCount,
  addFilterRef,
  searchRef,
  exporter,
}: ListCommandsOptions<Row>) {
  const { t } = useTranslation()
  const {
    views,
    active,
    open: openView,
  } = useSavedViews(config, state, actions)
  const { spec, page } = state
  const count = selection?.count ?? 0
  const clearSelection = selection?.clear ?? noop

  const commands = useMemo((): Command[] => {
    const C = 'admin:list.commands'
    const list = { scope: 'list' as const }
    const result: Command[] = views.map((view, index) => {
      const name = view.builtin ? t(view.labelKey ?? '') : (view.name ?? '')
      return {
        ...list,
        id: `list.view.${index + 1}`,
        title: t(`${C}.view`, { name }),
        group: 'views',
        icon: LuLayoutList,
        hotkey: index < 9 ? String(index + 1) : undefined,
        run: () => {
          const lit = active?.kind === 'known' && active.view.id === view.id
          if (lit && !active.modified) return
          openView(view)
          clearSelection()
        },
      }
    })

    if (config.search)
      result.push({
        ...list,
        id: 'list.search',
        title: t(`${C}.search`),
        group: 'filters',
        icon: LuSearch,
        hotkey: '/',
        run: () => searchRef.current?.focus(),
      })
    result.push({
      ...list,
      id: 'list.addFilter',
      title: t(`${C}.addFilter`),
      group: 'filters',
      icon: LuFilter,
      hotkey: ['f', 'ctrl+shift+f'],
      run: () => addFilterRef.current?.click(),
    })
    if (spec.filters.length > 0 || spec.where || spec.search)
      result.push({
        ...list,
        id: 'list.clearFilters',
        title: t(`${C}.clearFilters`),
        group: 'filters',
        icon: LuEraser,
        run: () =>
          actions.setSpec({ ...spec, filters: [], where: null, search: '' }),
      })
    if (config.demo.supported && config.demo.labelKey)
      result.push({
        ...list,
        id: 'list.demo',
        title: t(spec.includeDemo ? `${C}.demoOff` : `${C}.demoOn`, {
          label: t(config.demo.labelKey),
        }),
        group: 'filters',
        icon: LuEye,
        run: () => actions.setSpec({ ...spec, includeDemo: !spec.includeDemo }),
      })

    for (const field of groupableFields(config)) {
      if (field.id === spec.groupBy) continue
      result.push({
        ...list,
        id: `list.groupBy.${field.id}`,
        title: t(`${C}.groupBy`, { field: t(field.labelKey) }),
        group: 'list',
        icon: LuGroup,
        run: () => actions.setSpec({ ...spec, groupBy: field.id }),
      })
    }
    if (spec.groupBy && fieldOf(config, spec.groupBy))
      result.push({
        ...list,
        id: 'list.ungroup',
        title: t(`${C}.ungroup`),
        group: 'list',
        icon: LuUngroup,
        run: () => actions.setSpec({ ...spec, groupBy: null }),
      })
    result.push({
      ...list,
      id: 'list.export',
      title: t(`${C}.export`),
      group: 'list',
      icon: LuDownload,
      when: () => !exporter.running,
      run: () => void exporter.run(),
    })
    result.push(
      {
        ...list,
        id: 'list.previousPage',
        title: t(`${C}.previousPage`),
        group: 'list',
        icon: LuChevronLeft,
        hotkey: '[',
        when: () => page > 1,
        run: () => actions.setPage(page - 1),
      },
      {
        ...list,
        id: 'list.nextPage',
        title: t(`${C}.nextPage`),
        group: 'list',
        icon: LuChevronRight,
        hotkey: ']',
        when: () => page < pageCount,
        run: () => actions.setPage(page + 1),
      }
    )
    if (count > 0)
      result.push({
        ...list,
        id: 'list.clearSelection',
        title: t(`${C}.clearSelection`),
        group: 'selection',
        icon: LuSquareX,
        run: clearSelection,
      })
    return result
  }, [
    t,
    views,
    active,
    openView,
    config,
    spec,
    page,
    pageCount,
    count,
    clearSelection,
    actions,
    addFilterRef,
    searchRef,
    exporter,
  ])

  useRegisterCommands(commands)
}
