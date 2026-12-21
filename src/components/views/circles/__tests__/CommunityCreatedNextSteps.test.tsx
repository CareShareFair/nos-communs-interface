import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const search = vi.hoisted(() => ({
  params: new URLSearchParams(),
  set: vi.fn(),
}))
const captureEvent = vi.hoisted(() => vi.fn())

vi.mock('@/routing', async () => {
  const actual = await vi.importActual<typeof import('@/routing')>('@/routing')
  return {
    ...actual,
    useSearchParams: () => [search.params, search.set],
    Link: ({
      to,
      children,
      onClick,
    }: {
      to: string
      children: React.ReactNode
      onClick?: () => void
    }) => (
      <a href={to} onClick={onClick}>
        {children}
      </a>
    ),
  }
})

vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent }),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

import { CommunityCreatedNextSteps } from '../CommunityCreatedNextSteps'

const renderSteps = (canManage = true) => {
  const onInvite = vi.fn()
  const onAddMaterial = vi.fn()
  render(
    <ChakraProvider value={defaultSystem}>
      <CommunityCreatedNextSteps
        slug="atelier"
        canManage={canManage}
        onInvite={onInvite}
        onAddMaterial={onAddMaterial}
      />
    </ChakraProvider>
  )
  return { onInvite, onAddMaterial }
}

describe('CommunityCreatedNextSteps', () => {
  beforeEach(() => {
    search.params = new URLSearchParams()
    search.set.mockReset()
    captureEvent.mockReset()
  })

  it('stays hidden on an ordinary visit', () => {
    renderSteps()
    expect(
      screen.queryByText('communities.show.created.nextSteps.title')
    ).toBeNull()
  })

  it('stays hidden from someone who does not manage the community', () => {
    search.params = new URLSearchParams('created=1')
    renderSteps(false)
    expect(
      screen.queryByText('communities.show.created.nextSteps.title')
    ).toBeNull()
  })

  it('offers the next steps right after the creation and runs them', async () => {
    search.params = new URLSearchParams('created=1')
    const { onInvite, onAddMaterial } = renderSteps()

    expect(
      screen.getByText('communities.show.created.nextSteps.title')
    ).toBeTruthy()
    await userEvent.click(
      screen.getByText('communities.show.created.nextSteps.invite')
    )
    await userEvent.click(
      screen.getByText('communities.show.created.nextSteps.addMaterial')
    )
    expect(onInvite).toHaveBeenCalledOnce()
    expect(onAddMaterial).toHaveBeenCalledOnce()
    expect(
      screen
        .getByText('communities.show.created.nextSteps.complete')
        .closest('a')
        ?.getAttribute('href')
    ).toBe('/c/atelier/settings')
    expect(captureEvent).toHaveBeenCalledWith(
      'community_creation_next_step_clicked',
      { action: 'invite' }
    )
  })

  it('drops the parameter when dismissed, so a reload does not bring it back', async () => {
    search.params = new URLSearchParams('created=1&tab=members')
    renderSteps()

    await userEvent.click(
      screen.getByLabelText('communities.show.created.nextSteps.dismiss')
    )

    const [next, options] = search.set.mock.calls[0]
    expect((next as URLSearchParams).toString()).toBe('tab=members')
    expect(options).toEqual({ replace: true })
  })
})
