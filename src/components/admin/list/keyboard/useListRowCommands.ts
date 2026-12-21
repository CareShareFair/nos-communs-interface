import { type RefObject, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { useNavigate } from '@/routing'
import { type Command, useRegisterCommands } from '@/services/commands'

import type { ListPeek } from '../peek/useListPeek'
import type { ListSelectionApi } from '../selection/useListSelection'
import {
  currentRowIndex,
  moveRowFocus,
  rangeIds,
  rowIdOf,
  rowTriggers,
} from './rowFocus'

export interface ListRowKeysOptions {
  /** Holds the table: its rows' name buttons are found inside. */
  containerRef: RefObject<HTMLElement | null>
  /** The list's selection; without one (no check boxes), x and Shift+x are not offered. */
  selection?: ListSelectionApi
  peek: ListPeek
  /** The page of a row (`o`), or null when it has none. */
  editPathOf: (id: string) => string | null
}

/**
 * The row keys of an admin list, as hidden commands of `list` scope (listed in the help, not in
 * the palette): j/k and ↓/↑ move focus between the rows' name buttons, x checks the row under
 * focus (Shift+x up to the last one checked), Enter opens its preview, o its page, Escape closes
 * the preview, then clears the selection. Arrows only move once focus is on a row: elsewhere
 * they scroll the page as usual.
 */
export function useListRowCommands(options: ListRowKeysOptions) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const latest = useRef(options)
  useEffect(() => {
    latest.current = options
  })
  /** The last row moved to, kept when focus leaves the table (to the preview). */
  const lastId = useRef<string | null>(null)
  /** The last row checked with x: where Shift+x starts. */
  const anchorId = useRef<string | null>(null)

  const { containerRef } = options
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const onFocusIn = (event: FocusEvent) => {
      const triggers = rowTriggers(container)
      const index = currentRowIndex(triggers, event.target as Element, null)
      if (index >= 0) lastId.current = rowIdOf(triggers[index])
    }
    container.addEventListener('focusin', onFocusIn)
    return () => container.removeEventListener('focusin', onFocusIn)
  }, [containerRef])

  const commands = useMemo((): Command[] => {
    const container = () => latest.current.containerRef.current
    const currentId = (): string | null => {
      const triggers = rowTriggers(container())
      const index = currentRowIndex(
        triggers,
        document.activeElement,
        lastId.current ?? latest.current.peek.peekId
      )
      return index >= 0 ? rowIdOf(triggers[index]) : null
    }
    const focusInRows = () => {
      const active = document.activeElement
      return !!active?.closest('tr') && !!container()?.contains(active)
    }
    const move = (delta: 1 | -1) => {
      const id = moveRowFocus(
        container(),
        delta,
        lastId.current ?? latest.current.peek.peekId
      )
      if (id) lastId.current = id
    }
    const toggle = (range: boolean) => {
      const id = currentId()
      if (!id) return
      const selection = latest.current.selection
      if (!selection) return
      const { rowSelection, onRowSelectionChange } = selection
      const next: Record<string, boolean> = { ...rowSelection }
      if (range) {
        const pageIds = rowTriggers(container()).map(rowIdOf)
        for (const rowId of rangeIds(pageIds, anchorId.current, id))
          next[rowId] = true
      } else {
        next[id] = !rowSelection[id]
      }
      onRowSelectionChange(next)
      anchorId.current = id
    }
    const base = {
      group: 'list' as const,
      scope: 'list' as const,
      hidden: true,
    }
    const C = 'admin:list.commands'

    return [
      {
        ...base,
        id: 'list.row.next',
        title: t(`${C}.nextRow`),
        hotkey: 'j',
        run: () => move(1),
      },
      {
        ...base,
        id: 'list.row.next.arrow',
        title: t(`${C}.nextRow`),
        hotkey: 'arrowdown',
        when: focusInRows,
        run: () => move(1),
      },
      {
        ...base,
        id: 'list.row.previous',
        title: t(`${C}.previousRow`),
        hotkey: 'k',
        run: () => move(-1),
      },
      {
        ...base,
        id: 'list.row.previous.arrow',
        title: t(`${C}.previousRow`),
        hotkey: 'arrowup',
        when: focusInRows,
        run: () => move(-1),
      },
      {
        ...base,
        id: 'list.row.toggle',
        title: t(`${C}.toggleRow`),
        hotkey: 'x',
        when: () => !!latest.current.selection && currentId() !== null,
        run: () => toggle(false),
      },
      {
        ...base,
        id: 'list.row.toggleRange',
        title: t(`${C}.toggleRow`),
        hotkey: 'shift+x',
        when: () => !!latest.current.selection && currentId() !== null,
        run: () => toggle(true),
      },
      {
        ...base,
        id: 'list.row.peek',
        title: t(`${C}.openPeek`),
        hotkey: 'enter',
        when: () => currentId() !== null,
        run: () => {
          const id = currentId()
          if (!id) return
          const trigger = rowTriggers(container()).find(
            (element) => rowIdOf(element) === id
          )
          latest.current.peek.open(id, trigger)
        },
      },
      {
        ...base,
        id: 'list.row.open',
        title: t(`${C}.openRecord`),
        hotkey: 'o',
        when: () => {
          const id = currentId()
          return id !== null && latest.current.editPathOf(id) !== null
        },
        run: () => {
          const id = currentId()
          const path = id && latest.current.editPathOf(id)
          if (path) navigate(path)
        },
      },
      {
        ...base,
        id: 'list.escape',
        title: t(`${C}.escape`),
        hotkey: 'escape',
        when: () =>
          latest.current.peek.peekId !== null ||
          (latest.current.selection?.count ?? 0) > 0,
        run: () => {
          const { peek, selection } = latest.current
          if (peek.peekId !== null) peek.close()
          else selection?.clear()
        },
      },
    ]
  }, [t, navigate])

  useRegisterCommands(commands)
}
