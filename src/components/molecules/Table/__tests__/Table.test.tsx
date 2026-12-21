import {
  ColumnDef,
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  TableOptions,
  useReactTable,
} from '@tanstack/react-table'
import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'
import i18n from '@/translations'

import { Table } from '../Table'

type Row = { id: string; name: string; city: string }

const rows: Row[] = [
  { id: '1', name: 'Bruno', city: 'Lille' },
  { id: '2', name: 'Alice', city: 'Nantes' },
  { id: '3', name: 'Chloé', city: 'Arras' },
]

const columns: ColumnDef<Row>[] = [
  { accessorKey: 'name', header: 'Nom' },
  { accessorKey: 'city', header: 'Ville' },
  { accessorKey: 'id', header: 'Identifiant', enableSorting: false },
]

type HarnessProps = {
  options?: Partial<TableOptions<Row>>
  onRowClick?: (row: Row) => void
  hideHeader?: boolean
  /** Client-side sorting, the way the admin tables wire it. */
  clientSorting?: boolean
  emptyState?: React.ReactNode
  sortDescribedBy?: string
}

const Harness = ({
  options,
  onRowClick,
  hideHeader,
  clientSorting = true,
  emptyState,
  sortDescribedBy,
}: HarnessProps) => {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const table = useReactTable<Row>({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.id,
    // TanStack turns row selection on by default.
    enableRowSelection: false,
    ...(clientSorting
      ? {
          getSortedRowModel: getSortedRowModel(),
          onSortingChange: setSorting,
          state: { sorting },
        }
      : {}),
    ...options,
  })

  return (
    <Table
      table={table}
      onRowClick={onRowClick}
      hideHeader={hideHeader}
      emptyState={emptyState}
      sortDescribedBy={sortDescribedBy}
    />
  )
}

const header = (name: string) => screen.getByRole('columnheader', { name })

const firstColumn = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent)

beforeAll(() => {
  // The colour-mode provider of the test wrapper reads the system theme.
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  })
  // jsdom has no PointerEvent, which the checkbox builds when it loses focus.
  if (typeof window.PointerEvent !== 'function') {
    window.PointerEvent = MouseEvent as unknown as typeof PointerEvent
  }
})

describe('Table', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('fr')
  })

  it('renders a sortable header as a button and a fixed one as plain text', () => {
    render(<Harness />)

    const sortButton = within(header('Nom')).getByRole('button', {
      name: 'Nom',
    })
    expect(sortButton).toHaveAttribute('type', 'button')
    expect(header('Nom')).toHaveAttribute('aria-sort', 'none')

    expect(
      within(header('Identifiant')).queryByRole('button')
    ).not.toBeInTheDocument()
    expect(header('Identifiant')).not.toHaveAttribute('aria-sort')
  })

  it('draws the focus ring of a sort button with the 3:1 brand border token', () => {
    render(<Harness />)

    const classes = Array.from(
      within(header('Nom')).getByRole('button').classList
    )
    const focusRules = Array.from(document.styleSheets)
      .flatMap((sheet) => Array.from(sheet.cssRules))
      .map((rule) => rule.cssText)
      .filter(
        (css) =>
          css.includes('focus-visible') &&
          classes.some((name) => css.includes(`.${name}`))
      )
      .join('\n')

    // Step 400 (Communo's yellow) gives about 1.3:1 on the light canvas (WCAG 1.4.11).
    expect(focusRules).toContain('--chakra-colors-brand-border')
    expect(focusRules).not.toContain('--chakra-colors-brand-400')
  })

  it('sorts from the keyboard and reports the direction with aria-sort', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.tab()
    expect(within(header('Nom')).getByRole('button')).toHaveFocus()

    await user.keyboard('{Enter}')
    expect(header('Nom')).toHaveAttribute('aria-sort', 'ascending')
    expect(header('Ville')).toHaveAttribute('aria-sort', 'none')
    expect(firstColumn()).toEqual(['Alice', 'Bruno', 'Chloé'])

    await user.keyboard(' ')
    expect(header('Nom')).toHaveAttribute('aria-sort', 'descending')
    expect(firstColumn()).toEqual(['Chloé', 'Bruno', 'Alice'])

    await user.keyboard('{Enter}')
    expect(header('Nom')).toHaveAttribute('aria-sort', 'none')
    expect(firstColumn()).toEqual(['Bruno', 'Alice', 'Chloé'])
  })

  it('keeps the direction on the primary criterion of a multi-column sort', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(within(header('Nom')).getByRole('button'))
    await user.keyboard('{Shift>}')
    await user.click(within(header('Ville')).getByRole('button'))
    await user.keyboard('{/Shift}')

    expect(header('Nom')).toHaveAttribute('aria-sort', 'ascending')
    expect(header('Ville')).not.toHaveAttribute('aria-sort')
  })

  it('describes the next sort action in the current language', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const sortButton = within(header('Nom')).getByRole('button')

    expect(sortButton).toHaveAttribute('title', 'Trier par ordre croissant')
    await user.click(sortButton)
    expect(sortButton).toHaveAttribute('title', 'Trier par ordre décroissant')
    await user.click(sortButton)
    expect(sortButton).toHaveAttribute('title', 'Retirer le tri')

    await act(async () => {
      await i18n.changeLanguage('en')
    })
    await user.click(sortButton)
    expect(sortButton).toHaveAttribute('title', 'Sort ascending')
  })

  it('hands server-side sorting to the caller', async () => {
    const user = userEvent.setup()
    const onSortingChange = vi.fn()
    render(
      <Harness
        clientSorting={false}
        options={{
          manualSorting: true,
          onSortingChange,
          state: { sorting: [{ id: 'city', desc: true }] },
        }}
      />
    )

    expect(header('Ville')).toHaveAttribute('aria-sort', 'descending')
    // The rows come sorted from the server: the table leaves them as given.
    expect(firstColumn()).toEqual(['Bruno', 'Alice', 'Chloé'])

    await user.click(within(header('Nom')).getByRole('button'))
    expect(onSortingChange).toHaveBeenCalledTimes(1)
  })

  it('shows no sort control when nothing can sort the rows', () => {
    render(<Harness clientSorting={false} />)

    expect(
      within(screen.getAllByRole('row')[0]).queryByRole('button')
    ).not.toBeInTheDocument()
    expect(header('Nom')).not.toHaveAttribute('aria-sort')
  })

  it('shows no sort control when the table turns sorting off', () => {
    render(<Harness options={{ enableSorting: false }} />)

    expect(
      within(screen.getAllByRole('row')[0]).queryByRole('button')
    ).not.toBeInTheDocument()
    expect(header('Nom')).not.toHaveAttribute('aria-sort')
  })

  it('names the selection checkboxes in the current language', async () => {
    const { unmount } = render(
      <Harness options={{ enableRowSelection: true }} />
    )

    expect(
      screen.getByRole('checkbox', { name: 'Sélectionner toutes les lignes' })
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('checkbox', { name: 'Sélectionner la ligne' })
    ).toHaveLength(rows.length)

    unmount()
    await i18n.changeLanguage('en')
    render(<Harness options={{ enableRowSelection: true }} />)

    expect(
      screen.getByRole('checkbox', { name: 'Select all rows' })
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('checkbox', { name: 'Select row' })
    ).toHaveLength(rows.length)
  })

  it('selects rows from their checkbox without triggering the row click', async () => {
    const user = userEvent.setup()
    const onRowClick = vi.fn()
    const onRowSelectionChange = vi.fn()
    render(
      <Harness
        onRowClick={onRowClick}
        options={{
          enableRowSelection: true,
          onRowSelectionChange,
          state: { rowSelection: {} },
        }}
      />
    )

    await user.click(
      screen.getAllByRole('checkbox', { name: 'Sélectionner la ligne' })[0]
    )
    expect(onRowSelectionChange).toHaveBeenCalledTimes(1)
    expect(onRowClick).not.toHaveBeenCalled()

    await user.click(screen.getByRole('cell', { name: 'Alice' }))
    expect(onRowClick).toHaveBeenCalledWith(rows[1])
  })

  it('renders no header row when hideHeader is set', () => {
    render(<Harness hideHeader />)

    expect(screen.queryByRole('columnheader')).not.toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(rows.length)
  })

  it('keeps its headers and shows the empty state in a full-width row without rows', () => {
    render(<Harness options={{ data: [] }} emptyState="Aucun résultat" />)

    expect(header('Nom')).toBeInTheDocument()
    const cell = screen.getByRole('cell', { name: 'Aucun résultat' })
    expect(cell).toHaveAttribute('colspan', String(columns.length))
  })

  it('shows no empty row when there are rows, or no empty state', () => {
    render(<Harness emptyState="Aucun résultat" />)
    expect(screen.queryByText('Aucun résultat')).not.toBeInTheDocument()
  })

  it('points each sort button at the text describing how to sort', () => {
    render(<Harness sortDescribedBy="sort-hint" />)
    expect(
      within(header('Nom')).getByRole('button', { name: 'Nom' })
    ).toHaveAttribute('aria-describedby', 'sort-hint')
  })
})
