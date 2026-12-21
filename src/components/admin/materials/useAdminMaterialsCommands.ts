import { type RefObject, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuTrash2 } from 'react-icons/lu'

import type { ListExporter } from '@/components/admin/list/export/ListExportButton'
import { useListCommands } from '@/components/admin/list/keyboard/useListCommands'
import { useListRowCommands } from '@/components/admin/list/keyboard/useListRowCommands'
import type { ListPeek } from '@/components/admin/list/peek/useListPeek'
import type { ListSelectionApi } from '@/components/admin/list/selection/useListSelection'
import type {
  ListUrlActions,
  ListUrlState,
} from '@/components/admin/list/useListUrlState'
import { type Command, useRegisterCommands } from '@/services/commands'

import type { AdminMaterialListRow } from './adminMaterialListRow'
import { materialEditHref } from './materialLinks'
import { MATERIAL_LIST_CONFIG } from './materialListConfig'

/**
 * The keyboard and palette commands of the materials list: the list's own (views, search,
 * filter, pages, export), the row keys (j/k, x, Enter, o opens the admin edit page) and, with a
 * selection, « Supprimer la sélection », which opens the bulk confirmation.
 */
export function useAdminMaterialsCommands({
  state,
  actions,
  rows,
  selection,
  peek,
  pageCount,
  containerRef,
  addFilterRef,
  searchRef,
  exporter,
  onBulkDelete,
}: {
  state: ListUrlState
  actions: ListUrlActions
  rows: readonly AdminMaterialListRow[]
  selection: ListSelectionApi
  peek: ListPeek
  pageCount: number
  containerRef: RefObject<HTMLElement | null>
  addFilterRef: RefObject<HTMLButtonElement | null>
  searchRef: RefObject<HTMLInputElement | null>
  exporter: ListExporter
  onBulkDelete: () => void
}) {
  const { t } = useTranslation()

  useListCommands({
    config: MATERIAL_LIST_CONFIG,
    state,
    actions,
    selection,
    pageCount,
    addFilterRef,
    searchRef,
    exporter,
  })

  const editPathOf = useCallback(
    (id: string) => {
      const slug = rows.find((row) => row.id === id)?.slug
      return slug ? materialEditHref(slug) : null
    },
    [rows]
  )
  useListRowCommands({ containerRef, selection, peek, editPathOf })

  const count = selection.count
  const commands = useMemo(
    (): Command[] =>
      count === 0
        ? []
        : [
            {
              id: 'materials.bulk.delete',
              title: t('admin:list.materials.commands.deleteSelection', {
                count,
              }),
              group: 'selection',
              icon: LuTrash2,
              scope: 'list',
              danger: true,
              run: onBulkDelete,
            },
          ],
    [t, count, onBulkDelete]
  )
  useRegisterCommands(commands)
}
