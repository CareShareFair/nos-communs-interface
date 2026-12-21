import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { USER_LIST_CONFIG as config } from '@/components/admin/users/userListConfig'

import { fieldOf } from '../core/entityConfig'
import type { ListSpec } from '../core/listSpec'
import { ChoiceFilterForm } from '../filters/ChoiceFilterForm'
import { DateFilterForm } from '../filters/DateFilterForm'
import { NumberFilterForm } from '../filters/NumberFilterForm'
import { TextFilterForm } from '../filters/TextFilterForm'
import {
  ListCountContext,
  type ListCountTransport,
  type ListFacetBucket,
} from '../useListCount'
import { renderWithChakra as render } from './renderWithChakra'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'fr' } }),
}))

const field = (id: string) => fieldOf(config, id)!

const SPEC: ListSpec = {
  v: 1,
  entity: 'user',
  search: '',
  includeDemo: false,
  filters: [],
  where: null,
  sort: [],
  groupBy: null,
  columns: null,
}

/** A transport whose facets are `facets`, and which records what was asked. */
const facetTransport = (
  facets: Record<string, ListFacetBucket[]>,
  asked: Array<{ spec: ListSpec | null; fields: readonly string[] }> = []
): ListCountTransport => ({
  useCounts: (specs) => ({
    counts: specs.map(() => undefined),
    loading: false,
    failed: false,
  }),
  useFacets: (spec, fields) => {
    asked.push({ spec, fields })
    return { facets: spec ? facets : undefined, loading: false }
  },
})

describe('ChoiceFilterForm', () => {
  it('applies "is not" with the checked values', async () => {
    const onApply = vi.fn()
    render(<ChoiceFilterForm field={field('enabled')} onApply={onApply} />)

    const apply = screen.getByRole('button', {
      name: 'admin:list.filter.apply',
    })
    expect(apply).toBeDisabled()
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'admin:list.filter.condition' }),
      'not_in'
    )
    await userEvent.click(
      screen.getByRole('checkbox', { name: /list.users.choices.enabled/ })
    )
    await userEvent.click(apply)

    expect(onApply).toHaveBeenCalledWith({
      field: 'enabled',
      op: 'not_in',
      values: ['true'],
    })
  })

  it('opens on the clause it edits and shows each value with its facet count', () => {
    const asked: Array<{ spec: ListSpec | null; fields: readonly string[] }> =
      []
    render(
      <ListCountContext.Provider
        value={facetTransport(
          { enabled: [{ value: 'false', count: 12 }] },
          asked
        )}
      >
        <ChoiceFilterForm
          field={field('enabled')}
          initial={{ field: 'enabled', op: 'in', values: ['false'] }}
          onApply={vi.fn()}
          facetSpec={SPEC}
        />
      </ListCountContext.Provider>
    )
    expect(
      screen.getByRole('checkbox', { name: /choices.disabled\s*12/ })
    ).toBeChecked()
    // Known facet, value absent from it: no row has it.
    expect(
      screen.getByRole('checkbox', { name: /choices.enabled\s*0/ })
    ).not.toBeChecked()
    expect(asked.at(-1)).toEqual({ spec: SPEC, fields: ['enabled'] })
  })
})

describe('TextFilterForm', () => {
  it('starts on "contains" and trims the value', async () => {
    const onApply = vi.fn()
    render(<TextFilterForm field={field('lastname')} onApply={onApply} />)

    const input = screen.getByRole('textbox')
    await userEvent.type(input, '  dupont {Enter}')
    expect(onApply).toHaveBeenCalledWith({
      field: 'lastname',
      op: 'contains',
      values: ['dupont'],
    })
  })

  it('applies "does not contain", and emptiness without a value', async () => {
    const onApply = vi.fn()
    render(<TextFilterForm field={field('lastname')} onApply={onApply} />)
    const condition = screen.getByRole('combobox', {
      name: 'admin:list.filter.condition',
    })
    // No picked values on a field the server does not count.
    expect(
      screen.queryByRole('option', { name: 'admin:list.filter.picked.in' })
    ).toBeNull()

    await userEvent.selectOptions(condition, 'not_contains')
    await userEvent.type(screen.getByRole('textbox'), 'pont{Enter}')
    expect(onApply).toHaveBeenLastCalledWith({
      field: 'lastname',
      op: 'not_contains',
      values: ['pont'],
    })

    await userEvent.selectOptions(condition, 'is_empty')
    expect(screen.queryByRole('textbox')).toBeNull()
    await userEvent.click(
      screen.getByRole('button', { name: 'admin:list.filter.apply' })
    )
    expect(onApply).toHaveBeenLastCalledWith({
      field: 'lastname',
      op: 'is_empty',
      values: [],
    })
  })

  it('picks exact values among the counted ones on a facetable field', async () => {
    const onApply = vi.fn()
    render(
      <ListCountContext.Provider
        value={facetTransport({
          city: [
            { value: 'Lille', count: 12 },
            { value: null, count: 40 },
            { value: 'Lens', count: 3 },
          ],
        })}
      >
        <TextFilterForm
          field={field('city')}
          onApply={onApply}
          facetSpec={SPEC}
        />
      </ListCountContext.Provider>
    )
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'admin:list.filter.condition' }),
      'not_in'
    )
    // The rows without a city are `is_empty`, not a value to pick.
    expect(screen.getAllByRole('checkbox')).toHaveLength(2)
    await userEvent.click(screen.getByRole('checkbox', { name: /Lens\s*3/ }))
    await userEvent.click(
      screen.getByRole('button', { name: 'admin:list.filter.apply' })
    )
    expect(onApply).toHaveBeenCalledWith({
      field: 'city',
      op: 'not_in',
      values: ['Lens'],
    })
  })

  it('applies nothing for blank text', async () => {
    const onApply = vi.fn()
    render(<TextFilterForm field={field('email')} onApply={onApply} />)
    await userEvent.type(screen.getByRole('textbox'), '   {Enter}')
    expect(onApply).not.toHaveBeenCalled()
  })
})

describe('NumberFilterForm', () => {
  it('applies a whole number and refuses anything else', async () => {
    const onApply = vi.fn()
    render(
      <NumberFilterForm
        field={field('managedMaterialsCount')}
        onApply={onApply}
      />
    )
    const value = screen.getByRole('spinbutton', {
      name: 'admin:list.filter.value',
    })
    const apply = screen.getByRole('button', {
      name: 'admin:list.filter.apply',
    })
    expect(apply).toBeDisabled()
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'admin:list.filter.condition' }),
      'neq'
    )
    await userEvent.type(value, '0')
    await userEvent.click(apply)
    expect(onApply).toHaveBeenCalledWith({
      field: 'managedMaterialsCount',
      op: 'neq',
      values: ['0'],
    })
  })
})

describe('DateFilterForm', () => {
  it('applies a range of two days and refuses a reversed one', async () => {
    const onApply = vi.fn()
    render(<DateFilterForm field={field('createdAt')} onApply={onApply} />)
    const from = screen.getByLabelText('admin:list.filter.from')
    const to = screen.getByLabelText('admin:list.filter.to')
    const apply = screen.getByRole('button', {
      name: 'admin:list.filter.apply',
    })

    await userEvent.type(from, '2026-11-15')
    await userEvent.type(to, '2026-11-01')
    expect(apply).toBeDisabled()
    expect(screen.getByText('admin:list.filter.badRange')).toBeInTheDocument()

    await userEvent.clear(to)
    await userEvent.type(to, '2026-11-30')
    await userEvent.click(apply)
    expect(onApply).toHaveBeenCalledWith({
      field: 'createdAt',
      op: 'between',
      values: ['2026-11-15', '2026-11-30'],
    })
  })

  it('applies a recent period as a duration', async () => {
    const onApply = vi.fn()
    render(<DateFilterForm field={field('createdAt')} onApply={onApply} />)
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'admin:list.filter.condition' }),
      'last'
    )
    const amount = screen.getByRole('spinbutton', {
      name: 'admin:list.filter.amount',
    })
    await userEvent.clear(amount)
    await userEvent.type(amount, '2')
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'admin:list.filter.unit' }),
      'w'
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'admin:list.filter.apply' })
    )
    expect(onApply).toHaveBeenCalledWith({
      field: 'createdAt',
      op: 'last',
      values: ['2w'],
    })
  })

  it('opens a duration in any unit of the contract and applies it back unchanged', async () => {
    const onApply = vi.fn()
    render(
      <DateFilterForm
        field={field('lastLoginAt')}
        initial={{ field: 'lastLoginAt', op: 'last', values: ['12h'] }}
        onApply={onApply}
      />
    )
    expect(
      screen.getByRole('combobox', { name: 'admin:list.filter.unit' })
    ).toHaveValue('h')
    await userEvent.click(
      screen.getByRole('button', { name: 'admin:list.filter.apply' })
    )
    expect(onApply).toHaveBeenCalledWith({
      field: 'lastLoginAt',
      op: 'last',
      values: ['12h'],
    })
  })

  it('applies "before" a day and "older than" a duration, as written', async () => {
    const onApply = vi.fn()
    render(<DateFilterForm field={field('lastLoginAt')} onApply={onApply} />)
    const condition = screen.getByRole('combobox', {
      name: 'admin:list.filter.condition',
    })
    await userEvent.selectOptions(condition, 'before')
    await userEvent.type(
      screen.getByLabelText('admin:list.filter.day'),
      '2026-11-01'
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'admin:list.filter.apply' })
    )
    expect(onApply).toHaveBeenLastCalledWith({
      field: 'lastLoginAt',
      op: 'before',
      values: ['2026-11-01'],
    })

    await userEvent.selectOptions(condition, 'older_than')
    const amount = screen.getByRole('spinbutton', {
      name: 'admin:list.filter.amount',
    })
    await userEvent.clear(amount)
    await userEvent.type(amount, '1')
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'admin:list.filter.unit' }),
      'y'
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'admin:list.filter.apply' })
    )
    expect(onApply).toHaveBeenLastCalledWith({
      field: 'lastLoginAt',
      op: 'older_than',
      values: ['1y'],
    })
  })
})
