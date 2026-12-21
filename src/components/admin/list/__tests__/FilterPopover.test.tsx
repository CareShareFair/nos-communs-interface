import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { USER_LIST_CONFIG as config } from '@/components/admin/users/userListConfig'

import { filterableFields } from '../core/entityConfig'
import { emptyListSpec } from '../core/listSpec'
import { FilterPopover } from '../filters/FilterPopover'
import { renderWithChakra as render } from './renderWithChakra'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'fr' } }),
}))

describe('FilterPopover', () => {
  it('gives focus back to the field just left with « Retour aux champs »', async () => {
    render(
      <FilterPopover
        spec={emptyListSpec('user')}
        onSpecChange={vi.fn()}
        fields={filterableFields(config)}
      >
        <button type="button">open</button>
      </FilterPopover>
    )
    await userEvent.click(screen.getByRole('button', { name: 'open' }))
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'admin:accountManagement.users.table.city',
      })
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'admin:list.filter.back' })
    )

    // The popover stays open: focus must not fall back to the page.
    await waitFor(() =>
      expect(
        screen.getByRole('button', {
          name: 'admin:accountManagement.users.table.city',
        })
      ).toHaveFocus()
    )
  })
})
