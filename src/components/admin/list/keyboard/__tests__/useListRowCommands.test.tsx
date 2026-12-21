import { act, render, screen } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { commandRegistry, findHotkeyCommand } from '@/services/commands'

import type { ListPeek } from '../../peek/useListPeek'
import type { ListSelectionApi } from '../../selection/useListSelection'
import { useListRowCommands } from '../useListRowCommands'

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  translation: { t: (key: string) => key },
}))
vi.mock('@/routing', () => ({ useNavigate: () => mocks.navigate }))
vi.mock('react-i18next', () => ({
  useTranslation: () => mocks.translation,
}))

const IDS = ['a', 'b', 'c']

function Harness({
  selection,
  peek,
}: {
  selection: ListSelectionApi
  peek: ListPeek
}) {
  const ref = useRef<HTMLDivElement>(null)
  useListRowCommands({
    containerRef: ref,
    selection,
    peek,
    editPathOf: (id) => `/admin/users/${id}/edit`,
  })
  return (
    <>
      <input aria-label="search" />
      <div role="dialog">
        <button>in dialog</button>
      </div>
      <div ref={ref}>
        <table>
          <tbody>
            {IDS.map((id) => (
              <tr key={id}>
                <td>
                  <button data-peek-trigger={id}>{id}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

/** What the palette's dispatcher does with the registered commands. */
const dispatch = (event: KeyboardEvent) => {
  const command = findHotkeyCommand(event, commandRegistry.getSnapshot(), false)
  if (!command) return
  event.preventDefault()
  command.run()
}

const press = (
  key: string,
  init: KeyboardEventInit = {},
  target: Element = document.activeElement ?? document.body
) =>
  act(() => {
    target.dispatchEvent(
      new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
        ...init,
      })
    )
  })

const makeSelection = (rowSelection: Record<string, boolean> = {}) =>
  ({
    rowSelection,
    onRowSelectionChange: vi.fn(),
    count: Object.values(rowSelection).filter(Boolean).length,
    clear: vi.fn(),
  }) as unknown as ListSelectionApi

const makePeek = (peekId: string | null = null) =>
  ({ peekId, open: vi.fn(), close: vi.fn() }) as unknown as ListPeek

describe('useListRowCommands', () => {
  beforeEach(() => document.addEventListener('keydown', dispatch))
  afterEach(() => {
    document.removeEventListener('keydown', dispatch)
    commandRegistry.clear()
    vi.clearAllMocks()
  })

  it('moves focus between the rows with j / k, and with the arrows once on a row', () => {
    render(<Harness selection={makeSelection()} peek={makePeek()} />)
    const name = (id: string) => screen.getByRole('button', { name: id })

    // From the page, an arrow scrolls: it is not taken.
    press('ArrowDown', {}, document.body)
    expect(document.activeElement).toBe(document.body)

    press('j', {}, document.body)
    expect(name('a')).toHaveFocus()
    press('ArrowDown')
    expect(name('b')).toHaveFocus()
    press('k')
    expect(name('a')).toHaveFocus()
  })

  it('x checks the focused row, Shift+x up to the last one checked', () => {
    const selection = makeSelection()
    render(<Harness selection={selection} peek={makePeek()} />)
    press('j', {}, document.body)
    press('x')
    expect(selection.onRowSelectionChange).toHaveBeenLastCalledWith({ a: true })

    press('j')
    press('j')
    press('X', { shiftKey: true })
    expect(selection.onRowSelectionChange).toHaveBeenLastCalledWith({
      a: true,
      b: true,
      c: true,
    })
  })

  it('ignores the row keys in a field and in a dialog', () => {
    const selection = makeSelection()
    render(<Harness selection={selection} peek={makePeek()} />)

    press('j', {}, screen.getByRole('textbox', { name: 'search' }))
    press('j', {}, screen.getByRole('button', { name: 'in dialog' }))
    expect(screen.getByRole('button', { name: 'a' })).not.toHaveFocus()

    screen.getByRole('button', { name: 'b' }).focus()
    press('x', {}, screen.getByRole('textbox', { name: 'search' }))
    expect(selection.onRowSelectionChange).not.toHaveBeenCalled()
  })

  it('opens the page of the focused row with o', () => {
    render(<Harness selection={makeSelection()} peek={makePeek()} />)
    screen.getByRole('button', { name: 'c' }).focus()
    press('o')
    expect(mocks.navigate).toHaveBeenCalledWith('/admin/users/c/edit')
  })

  it('Enter opens the preview of the last row moved to when focus is elsewhere', () => {
    const peek = makePeek()
    render(<Harness selection={makeSelection()} peek={peek} />)
    press('j', {}, document.body)
    press('j')
    act(() => (document.activeElement as HTMLElement).blur())
    press('Enter', {}, document.body)
    expect(peek.open).toHaveBeenCalledWith(
      'b',
      screen.getByRole('button', { name: 'b' })
    )
  })

  it('Escape closes the preview first, then clears the selection', () => {
    const peek = makePeek('a')
    const selection = makeSelection({ b: true })
    const { rerender } = render(<Harness selection={selection} peek={peek} />)
    press('Escape', {}, document.body)
    expect(peek.close).toHaveBeenCalledTimes(1)
    expect(selection.clear).not.toHaveBeenCalled()

    rerender(<Harness selection={selection} peek={makePeek(null)} />)
    press('Escape', {}, document.body)
    expect(selection.clear).toHaveBeenCalledTimes(1)
  })
})
