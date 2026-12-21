import { type RefObject, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuUserCheck, LuUserX } from 'react-icons/lu'

import type { ListExporter } from '@/components/admin/list/export/ListExportButton'
import { useListCommands } from '@/components/admin/list/keyboard/useListCommands'
import { useListRowCommands } from '@/components/admin/list/keyboard/useListRowCommands'
import type { ListPeek } from '@/components/admin/list/peek/useListPeek'
import type { ListSelectionApi } from '@/components/admin/list/selection/useListSelection'
import type {
  ListUrlActions,
  ListUrlState,
} from '@/components/admin/list/useListUrlState'
import type { AdminUserTableRow } from '@/components/molecules/Table/User/useAdminUserTableColumns'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'
import { type Command, useRegisterCommands } from '@/services/commands'

import { USER_LIST_CONFIG } from './userListConfig'

/**
 * The palette commands and keyboard shortcuts of the users list: the list's own (views,
 * filters, pages, rows) and « Activer / Désactiver N utilisateurs » on the selection, which open
 * the same confirmation as the selection bar — never the change itself.
 */
export function useAdminUsersCommands({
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
  onBulk,
}: {
  state: ListUrlState
  actions: ListUrlActions
  rows: readonly AdminUserTableRow[]
  selection: ListSelectionApi
  peek: ListPeek
  pageCount: number
  containerRef: RefObject<HTMLElement | null>
  addFilterRef: RefObject<HTMLButtonElement | null>
  searchRef: RefObject<HTMLInputElement | null>
  exporter: ListExporter
  /** Opens the bulk confirmation: true to enable, false to disable. */
  onBulk: (enable: boolean) => void
}) {
  const { t } = useTranslation()

  useListCommands({
    config: USER_LIST_CONFIG,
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
      return slug ? generatePath(AdminRoutes.UserEdit, { slug }) : null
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
              id: 'users.bulk.disable',
              title: t('admin:list.users.commands.disable', { count }),
              group: 'selection',
              icon: LuUserX,
              scope: 'list',
              danger: true,
              run: () => onBulk(false),
            },
            {
              id: 'users.bulk.enable',
              title: t('admin:list.users.commands.enable', { count }),
              group: 'selection',
              icon: LuUserCheck,
              scope: 'list',
              danger: true,
              run: () => onBulk(true),
            },
          ],
    [t, count, onBulk]
  )
  useRegisterCommands(commands)
}
