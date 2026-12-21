import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { USER_LIST_CONFIG as config } from '@/components/admin/users/userListConfig'

import { clauseLabel } from '../clauseLabel'
import { fieldOf } from '../core/entityConfig'
import { emptyListSpec } from '../core/listSpec'
import { ChoiceFilterForm } from '../filters/ChoiceFilterForm'
import { valueOptions } from '../filters/valueOptions'
import { ListCountContext, type ListCountTransport } from '../useListCount'
import { ListValueContext, type ListValueTransport } from '../useListValues'
import { renderWithChakra as render } from './renderWithChakra'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'fr' } }),
}))

const community = fieldOf(config, 'community')!
const t = (key: string) => key

const BUCKETS = [
  { value: 'getigne', label: 'Gétigné Collectif', count: 5 },
  { value: 'roses', label: 'Résidence Les Roses', count: 3 },
  { value: null, label: null, count: 8 },
]

/** What the server answers to a facet search: values beyond the 50 most frequent, counted. */
const SEARCHED = [
  { value: 'getigne', label: 'Gétigné Collectif', count: 5 },
  { value: 'lointaine', label: 'Communauté lointaine', count: 2 },
]

const facetSearches: string[] = []

const counts: ListCountTransport = {
  useCounts: (specs) => ({
    counts: specs.map(() => undefined),
    loading: false,
    failed: false,
  }),
  useFacets: (spec, _fields, search) => {
    if (spec && search) facetSearches.push(search)
    return {
      facets: spec ? { community: search ? SEARCHED : BUCKETS } : undefined,
      loading: false,
    }
  },
}

const values: ListValueTransport = {
  useLabels: () => ({ community: { roses: 'Résidence Les Roses' } }),
}

const renderForm = (
  onApply = vi.fn(),
  initial?: Parameters<typeof ChoiceFilterForm>[0]['initial']
) => {
  render(
    <ListCountContext.Provider value={counts}>
      <ListValueContext.Provider value={values}>
        <ChoiceFilterForm
          field={community}
          initial={initial}
          onApply={onApply}
          facetSpec={emptyListSpec('user')}
        />
      </ListValueContext.Provider>
    </ListCountContext.Provider>
  )
  return onApply
}

describe('the filter of a looked-up field (communities)', () => {
  it('shows each value by name with its count, and applies its slug', async () => {
    const onApply = renderForm()
    expect(screen.getByText('Gétigné Collectif')).toBeInTheDocument()
    expect(screen.getByText('5')).toBeInTheDocument()
    await userEvent.click(screen.getByText('Gétigné Collectif'))
    await userEvent.click(
      screen.getByRole('button', { name: 'admin:list.filter.apply' })
    )
    expect(onApply).toHaveBeenCalledWith({
      field: 'community',
      op: 'in',
      values: ['getigne'],
    })
  })

  it('filters the counted values without accents, then shows what the server found, counted', async () => {
    renderForm()
    await userEvent.type(
      screen.getByRole('searchbox', { name: 'admin:list.filter.searchValues' }),
      'getigne'
    )
    expect(screen.getByText('Gétigné Collectif')).toBeInTheDocument()
    expect(screen.queryByText('Résidence Les Roses')).not.toBeInTheDocument()
    // The facet is searched by the server, beyond its 50 most frequent values, with counts.
    await waitFor(() =>
      expect(screen.getByText('Communauté lointaine')).toBeInTheDocument()
    )
    expect(facetSearches).toContain('getigne')
    expect(
      screen.getByRole('checkbox', { name: /Communauté lointaine/ })
    ).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('« Sans communauté » applies emptiness, and its complement under « n’est pas »', async () => {
    const onApply = renderForm()
    expect(screen.getByText('8')).toBeInTheDocument()
    await userEvent.click(
      screen.getByText('admin:list.users.values.noCommunity')
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'admin:list.filter.apply' })
    )
    expect(onApply).toHaveBeenLastCalledWith({
      field: 'community',
      op: 'is_empty',
      values: [],
    })
  })

  it('opens an edited clause on its values, even beyond the counted ones', () => {
    renderForm(vi.fn(), {
      field: 'community',
      op: 'not_in',
      values: ['ailleurs'],
    })
    expect(screen.getByRole('checkbox', { name: /ailleurs/ })).toBeChecked()
  })

  it('reads in a chip by name, and emptiness in the field’s own words', () => {
    const labelOf = (field: string, value: string) =>
      field === 'community' && value === 'roses'
        ? 'Résidence Les Roses'
        : undefined
    expect(
      clauseLabel(
        community,
        { field: 'community', op: 'in', values: ['roses'] },
        t,
        labelOf
      )
    ).toBe('admin:list.chip.values')
    expect(
      clauseLabel(
        community,
        { field: 'community', op: 'is_empty', values: [] },
        t
      )
    ).toBe('admin:list.users.values.noCommunity')
    expect(
      clauseLabel(
        community,
        { field: 'community', op: 'is_not_empty', values: [] },
        t
      )
    ).toBe('admin:list.users.values.someCommunity')
  })
})

describe('valueOptions', () => {
  it('counts 0 a value missing from a complete facet, nothing from a full one', () => {
    const complete = valueOptions({
      buckets: BUCKETS,
      selected: ['x'],
      labels: {},
      search: '',
    })
    expect(complete.find((option) => option.value === 'x')?.count).toBe(0)
    const full = Array.from({ length: 50 }, (_, index) => ({
      value: `c${index}`,
      label: `C${index}`,
      count: 1,
    }))
    const capped = valueOptions({
      buckets: full,
      selected: ['x'],
      labels: {},
      search: '',
    })
    expect(capped.find((option) => option.value === 'x')?.count).toBeUndefined()
  })

  it('offers what the server found for the search, each with its count', () => {
    const full = Array.from({ length: 50 }, (_, index) => ({
      value: `c${index}`,
      label: `C${index}`,
      count: 9,
    }))
    const options = valueOptions({
      buckets: full,
      searched: [{ value: 'far', label: 'Far away', count: 1 }],
      selected: ['c3'],
      labels: {},
      search: 'far',
    })
    expect(options).toEqual([
      { value: 'far', label: 'Far away', count: 1 },
      { value: 'c3', label: 'C3', count: 9 },
    ])
  })
})
