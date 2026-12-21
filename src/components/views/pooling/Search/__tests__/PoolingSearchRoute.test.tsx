import { render, screen } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { PoolingSearchRoute } from '../PoolingSearchRoute'

let flagOn: boolean | undefined = false
vi.mock('@/hooks/featureFlags', () => ({
  useNewSearchFeatureState: () => flagOn,
}))

type Membership = { node: { status: string } }
let auth: {
  loading: boolean
  user: null | { circleMemberships: { edges: Membership[] } }
}
vi.mock('@/auth/useAuth', () => ({ useAuth: () => auth }))

vi.mock('../SearchView', () => ({
  SearchView: () => <div data-testid="legacy-search" />,
}))
vi.mock('../v2/SearchPage', () => ({
  SearchPage: () => <div data-testid="new-search" />,
}))
vi.mock('@/components/atoms/Loader/FullScreenLoader', () => ({
  FullScreenLoader: () => <div data-testid="flag-loader" />,
}))

const member = (status: string) => ({
  loading: false,
  user: { circleMemberships: { edges: [{ node: { status } }] } },
})

beforeEach(() => {
  flagOn = false
  auth = member('ok')
})

describe('PoolingSearchRoute', () => {
  it('keeps the current search while the flag is off', () => {
    render(<PoolingSearchRoute />)

    expect(screen.getByTestId('legacy-search')).toBeInTheDocument()
  })

  it('shows the new search to a member when the flag is on', () => {
    flagOn = true
    render(<PoolingSearchRoute />)

    expect(screen.getByTestId('new-search')).toBeInTheDocument()
  })

  it.each([
    ['anonymous visitors', { loading: false, user: null }],
    ['users without a community', member('pending')],
    ['a loading session', { ...member('ok'), loading: true }],
  ])('leaves %s on the current screens even with the flag', (_, state) => {
    flagOn = true
    auth = state
    render(<PoolingSearchRoute />)

    expect(screen.getByTestId('legacy-search')).toBeInTheDocument()
  })

  it('waits for the flag of a member instead of mounting the current search', () => {
    flagOn = undefined
    render(<PoolingSearchRoute />)

    expect(screen.getByTestId('flag-loader')).toBeInTheDocument()
    expect(screen.queryByTestId('legacy-search')).not.toBeInTheDocument()
    expect(screen.queryByTestId('new-search')).not.toBeInTheDocument()
  })

  it.each([
    ['anonymous visitors', { loading: false, user: null }],
    ['users without a community', member('pending')],
  ])('does not hold %s behind a loading flag', (_, state) => {
    flagOn = undefined
    auth = state
    render(<PoolingSearchRoute />)

    expect(screen.getByTestId('legacy-search')).toBeInTheDocument()
  })
})
