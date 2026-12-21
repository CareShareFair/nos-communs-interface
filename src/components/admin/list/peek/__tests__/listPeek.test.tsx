import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { USER_LIST_CONFIG as config } from '@/components/admin/users/userListConfig'

import { renderWithChakra } from '../../__tests__/renderWithChakra'
import { useListUrlState } from '../../useListUrlState'
import { ListPeekLayout } from '../ListPeekLayout'
import { PEEK_TRIGGER_ATTRIBUTE, useListPeek } from '../useListPeek'

beforeAll(() => {
  // Chakra's breakpoint hook asks the media; jsdom has none: a screen past every breakpoint.
  if (!window.matchMedia)
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: query.includes('min-width'),
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }),
    })
})

const ROWS = ['/users/ada', '/users/bob']

/** A list of two rows whose names open the preview, as the users table does. */
function Harness() {
  const [state, actions] = useListUrlState(config)
  const peek = useListPeek(state.peek, actions.setPeek)
  return (
    <main>
      <ListPeekLayout
        peek={peek}
        regionId="peek"
        title={`Fiche ${state.peek ?? ''}`}
        label={`Aperçu de ${state.peek ?? ''}`}
        content={
          <>
            <p>Contenu</p>
            <button type="button">Action</button>
          </>
        }
      >
        {ROWS.map((id) => (
          <button
            key={id}
            type="button"
            {...{ [PEEK_TRIGGER_ATTRIBUTE]: id }}
            aria-expanded={state.peek === id}
            onClick={(event) => peek.open(id, event.currentTarget)}
          >
            {id}
          </button>
        ))}
      </ListPeekLayout>
    </main>
  )
}

const setup = (search = '') => {
  const onUrlUpdate = vi.fn<(event: UrlUpdateEvent) => void>()
  renderWithChakra(
    <NuqsTestingAdapter
      searchParams={search}
      onUrlUpdate={onUrlUpdate}
      hasMemory
    >
      <Harness />
    </NuqsTestingAdapter>
  )
  return { onUrlUpdate }
}

const lastUpdate = (mock: ReturnType<typeof vi.fn>) =>
  mock.mock.calls[mock.mock.calls.length - 1][0] as UrlUpdateEvent

describe('the list preview', () => {
  it('opens from a row: peek in the URL by replacement, focus on its title', async () => {
    const { onUrlUpdate } = setup('?f=enabled.in.false')
    fireEvent.click(screen.getByRole('button', { name: '/users/bob' }))

    const region = await screen.findByRole('complementary', {
      name: 'Aperçu de /users/bob',
    })
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled())
    const update = lastUpdate(onUrlUpdate)
    expect(update.options.history).toBe('replace')
    expect(update.searchParams.get('peek')).toBe('/users/bob')
    expect(update.searchParams.getAll('f')).toEqual(['enabled.in.false'])
    expect(
      screen.getByRole('heading', { name: 'Fiche /users/bob' })
    ).toHaveFocus()
    // Non-modal: the rows stay reachable beside it.
    expect(region).toHaveAttribute('id', 'peek')
    expect(
      screen.getByRole('button', { name: '/users/ada' })
    ).not.toHaveAttribute('aria-hidden')
  })

  it('closes on Escape inside it and gives focus back to the row', async () => {
    const { onUrlUpdate } = setup()
    const trigger = screen.getByRole('button', { name: '/users/ada' })
    fireEvent.click(trigger)
    const action = await screen.findByRole('button', { name: 'Action' })

    fireEvent.keyDown(action, { key: 'Escape' })
    await waitFor(() =>
      expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
    )
    expect(lastUpdate(onUrlUpdate).searchParams.get('peek')).toBeNull()
    expect(lastUpdate(onUrlUpdate).options.history).toBe('replace')
    await waitFor(() =>
      expect(screen.getByRole('button', { name: '/users/ada' })).toHaveFocus()
    )
  })

  it('closes with its close button, focus back to the row', async () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: '/users/bob' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'admin:list.peek.close' })
    )
    await waitFor(() =>
      expect(screen.getByRole('button', { name: '/users/bob' })).toHaveFocus()
    )
  })

  it('moves to another row: the new title takes the focus', async () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: '/users/ada' }))
    await screen.findByRole('heading', { name: 'Fiche /users/ada' })
    fireEvent.click(screen.getByRole('button', { name: '/users/bob' }))
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'Fiche /users/bob' })
      ).toHaveFocus()
    )
  })

  it('shows the preview of a link without taking the focus', async () => {
    setup('?peek=%2Fusers%2Fada')
    const heading = await screen.findByRole('heading', {
      name: 'Fiche /users/ada',
    })
    expect(heading).not.toHaveFocus()
  })

  it('leaves Escape alone when it comes from outside the region', async () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: '/users/ada' }))
    await screen.findByRole('complementary')
    await act(async () => {
      fireEvent.keyDown(document.body, { key: 'Escape' })
    })
    expect(screen.getByRole('complementary')).toBeInTheDocument()
  })
})
