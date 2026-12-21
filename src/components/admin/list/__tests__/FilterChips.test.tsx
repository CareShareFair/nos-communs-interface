import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React, { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { USER_LIST_CONFIG as config } from '@/components/admin/users/userListConfig'
import { renderWithChakra as render } from './renderWithChakra'

import { emptyListSpec, type ListSpec } from '../core/listSpec'
import { FilterChips } from '../FilterChips'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.label ? `${key}:${options.label}` : key,
    i18n: { language: 'fr' },
  }),
}))

const spec: ListSpec = {
  ...emptyListSpec('user'),
  search: 'du',
  filters: [
    { field: 'enabled', op: 'in', values: ['false'] },
    { field: 'lastname', op: 'contains', values: ['dupont'] },
  ],
}

describe('FilterChips', () => {
  it('renders nothing without filters', () => {
    const { container } = render(
      <FilterChips
        config={config}
        spec={emptyListSpec('user')}
        onSpecChange={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('lists one chip per clause, each removable on its own', async () => {
    const onSpecChange = vi.fn()
    const onFocusAfterRemoval = vi.fn()
    render(
      <FilterChips
        config={config}
        spec={spec}
        onSpecChange={onSpecChange}
        onFocusAfterRemoval={onFocusAfterRemoval}
      />
    )
    const list = screen.getByRole('list', { name: 'admin:list.chip.listLabel' })
    // Explicit: Safari drops the list role of a `list-style: none` list.
    expect(list).toHaveAttribute('role', 'list')
    expect(list.querySelectorAll('li')).toHaveLength(2)

    const remove = screen.getAllByRole('button', {
      name: /^admin:list.chip.remove:/,
    })
    await userEvent.click(remove[0])
    expect(onSpecChange).toHaveBeenCalledWith(
      expect.objectContaining({
        search: 'du',
        filters: [{ field: 'lastname', op: 'contains', values: ['dupont'] }],
      })
    )
    expect(onFocusAfterRemoval).toHaveBeenCalled()
  })

  it('clears every clause but keeps the search', async () => {
    const onSpecChange = vi.fn()
    render(
      <FilterChips config={config} spec={spec} onSpecChange={onSpecChange} />
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'admin:list.toolbar.clearFilters' })
    )
    expect(onSpecChange).toHaveBeenCalledWith(
      expect.objectContaining({ search: 'du', filters: [] })
    )
  })

  it('opens the clause of a chip for editing', async () => {
    render(<FilterChips config={config} spec={spec} onSpecChange={vi.fn()} />)
    await userEvent.click(
      screen.getAllByRole('button', { name: /^admin:list.chip.edit:/ })[0]
    )
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', { name: /choices.disabled/ })
    ).toBeChecked()
  })

  /** The chips over a spec they really change, as the URL state does. */
  function Stateful({
    onFocusAfterRemoval,
  }: {
    onFocusAfterRemoval?: () => void
  }) {
    const [current, setCurrent] = useState(spec)
    return (
      <FilterChips
        config={config}
        spec={current}
        onSpecChange={setCurrent}
        onFocusAfterRemoval={onFocusAfterRemoval}
      />
    )
  }

  it('moves focus to the chip of the edited clause, which replaced the old one', async () => {
    render(<Stateful />)
    await userEvent.click(
      screen.getAllByRole('button', { name: /^admin:list.chip.edit:/ })[1]
    )
    await screen.findByRole('dialog')
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'admin:list.filter.condition' }),
      'not_contains'
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'admin:list.filter.apply' })
    )

    await waitFor(() =>
      expect(document.activeElement).toHaveAttribute(
        'data-clause',
        'lastname.not_contains.dupont'
      )
    )
  })

  it('hands focus over after « Retirer le filtre » in the popover', async () => {
    const onFocusAfterRemoval = vi.fn()
    render(<Stateful onFocusAfterRemoval={onFocusAfterRemoval} />)
    await userEvent.click(
      screen.getAllByRole('button', { name: /^admin:list.chip.edit:/ })[1]
    )
    await screen.findByRole('dialog')
    await userEvent.click(
      screen.getByRole('button', { name: 'admin:list.filter.remove' })
    )
    expect(onFocusAfterRemoval).toHaveBeenCalled()
    expect(
      screen.getAllByRole('button', { name: /^admin:list.chip.edit:/ })
    ).toHaveLength(1)
  })
})
