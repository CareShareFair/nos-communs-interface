import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { USER_LIST_CONFIG as config } from '@/components/admin/users/userListConfig'

import { emptyListSpec, type ListSpec } from '../core/listSpec'
import { FilterChips } from '../FilterChips'
import { WhereBuilderDialog } from '../filters/WhereBuilderDialog'
import {
  addGroup,
  addNode,
  clauseAt,
  draftToWhere,
  emptyDraft,
  isFull,
  removeNode,
  replaceClause,
  setGroupOp,
} from '../filters/whereDraft'
import { renderWithChakra as render } from './renderWithChakra'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.label !== undefined
        ? `${key}:${options.label}`
        : options?.count !== undefined
          ? `${key}:${options.count}`
          : key,
    i18n: { language: 'fr' },
  }),
}))

const disabled = { field: 'enabled', op: 'in', values: ['false'] } as const
const dupont = {
  field: 'lastname',
  op: 'contains',
  values: ['dupont'],
} as const
const recent = { field: 'createdAt', op: 'last', values: ['7d'] } as const

describe('whereDraft', () => {
  it('adds, edits and removes clauses and groups by path', () => {
    let draft = emptyDraft('or')
    draft = addNode(draft, [], dupont)
    draft = addGroup(draft)
    draft = addNode(draft, [1], disabled)
    draft = addNode(draft, [1], recent)
    expect(draft).toEqual({ or: [dupont, { and: [disabled, recent] }] })

    // A group in a group would be a third level: refused.
    expect(addNode(draft, [1], emptyDraft())).toBe(draft)

    expect(clauseAt(draft, [1, 1])).toEqual(recent)
    draft = replaceClause(draft, [1, 1], { ...recent, values: ['1d'] })
    draft = setGroupOp(draft, [1], 'or')
    draft = removeNode(draft, [0])
    expect(draft).toEqual({
      or: [{ or: [disabled, { ...recent, values: ['1d'] }] }],
    })
  })

  it('leaves the builder canonical, without empty groups, or null', () => {
    expect(draftToWhere(emptyDraft())).toBeNull()
    expect(draftToWhere(addGroup(emptyDraft()))).toBeNull()
    expect(draftToWhere({ and: [{ or: [] }, recent, dupont, recent] })).toEqual(
      { and: [recent, dupont] }
    )
  })

  it('stops at 30 clauses', () => {
    let draft = emptyDraft()
    for (let day = 1; day <= 30; day += 1)
      draft = addNode(draft, [], {
        field: 'createdAt',
        op: 'last',
        values: [`${day}d`],
      })
    expect(isFull(draft)).toBe(true)
  })
})

const addEnabledClause = async (
  addButton: HTMLElement,
  op: 'in' | 'not_in'
) => {
  await userEvent.click(addButton)
  const editor = screen.getByRole('group', { name: 'admin:list.where.editor' })
  await userEvent.selectOptions(
    within(editor).getByRole('combobox', { name: 'admin:list.where.field' }),
    'enabled'
  )
  if (op === 'not_in')
    await userEvent.selectOptions(
      within(editor).getByRole('combobox', {
        name: 'admin:list.filter.condition',
      }),
      'not_in'
    )
  await userEvent.click(
    within(editor).getByRole('checkbox', { name: /list.users.choices.enabled/ })
  )
  await userEvent.click(
    within(editor).getByRole('button', { name: 'admin:list.filter.apply' })
  )
}

describe('WhereBuilderDialog', () => {
  it('builds an OR of a clause and an AND group, and applies it as `where`', async () => {
    const onSpecChange = vi.fn()
    const spec: ListSpec = { ...emptyListSpec('user'), filters: [dupont] }
    render(
      <WhereBuilderDialog
        open
        config={config}
        spec={spec}
        onSpecChange={onSpecChange}
        onClose={vi.fn()}
      />
    )
    expect(
      screen.getByRole('combobox', { name: 'admin:list.where.rootOp' })
    ).toHaveValue('or')

    await addEnabledClause(
      screen.getByRole('button', { name: 'admin:list.where.addClause' }),
      'in'
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'admin:list.where.addGroup' })
    )
    // The group's « + Condition » comes first, inside the group.
    await addEnabledClause(
      screen.getAllByRole('button', { name: 'admin:list.where.addClause' })[0],
      'not_in'
    )
    expect(
      screen.getAllByRole('button', { name: /admin:list.where.removeClause/ })
    ).toHaveLength(2)

    await userEvent.click(
      screen.getByRole('button', { name: 'admin:list.where.apply' })
    )
    expect(onSpecChange).toHaveBeenCalledWith({
      ...spec,
      where: {
        or: [
          { field: 'enabled', op: 'in', values: ['true'] },
          { and: [{ field: 'enabled', op: 'not_in', values: ['true'] }] },
        ],
      },
    })
  })

  it('opens on the tree of the spec and can remove it', async () => {
    const onSpecChange = vi.fn()
    const spec: ListSpec = {
      ...emptyListSpec('user'),
      where: { and: [disabled, recent] },
    }
    render(
      <WhereBuilderDialog
        open
        config={config}
        spec={spec}
        onSpecChange={onSpecChange}
        onClose={vi.fn()}
      />
    )
    expect(
      screen.getByRole('combobox', { name: 'admin:list.where.rootOp' })
    ).toHaveValue('and')
    expect(
      screen.getAllByRole('button', { name: /admin:list.where.removeClause/ })
    ).toHaveLength(2)
    await userEvent.click(
      screen.getByRole('button', { name: 'admin:list.where.clear' })
    )
    expect(onSpecChange).toHaveBeenCalledWith({ ...spec, where: null })
  })
})

describe('FilterChips with a tree', () => {
  it('sums the tree up in one chip, removable on its own', async () => {
    const onSpecChange = vi.fn()
    const spec: ListSpec = {
      ...emptyListSpec('user'),
      where: { or: [disabled, recent] },
    }
    render(
      <FilterChips config={config} spec={spec} onSpecChange={onSpecChange} />
    )
    const label = 'admin:list.where.chip:2'
    expect(
      screen.getByRole('button', { name: `admin:list.chip.edit:${label}` })
    ).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: `admin:list.chip.remove:${label}` })
    )
    expect(onSpecChange).toHaveBeenCalledWith({ ...spec, where: null })
  })
})
