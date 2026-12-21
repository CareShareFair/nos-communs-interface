import { render, screen } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AuthenticatedHomeContent } from '../AuthenticatedHomeContent'

let flagOn: boolean | undefined = false
vi.mock('@/hooks/featureFlags', () => ({
  useNewSearchFeatureState: () => flagOn,
}))
vi.mock('@/hooks/useContext', () => ({
  useContext: () => ({ isCircle: false }),
}))
vi.mock('@/components/views/HomeView/SearchHome/SearchHome', () => ({
  SearchHome: () => <div data-testid="search-home" />,
}))
vi.mock('../WelcomeSection', () => ({
  WelcomeSection: () => <div data-testid="welcome" />,
}))
vi.mock('../LatestMaterialsSection', () => ({
  LatestMaterialsSection: () => null,
}))
vi.mock('../UserBookingsSection', () => ({
  UserBookingsSection: () => null,
}))
vi.mock('../SuggestedCommunitiesSection', () => ({
  SuggestedCommunitiesSection: () => null,
}))
vi.mock('@/nosCommuns/bienDemarrer/BienDemarrerCarte', () => ({
  BienDemarrerCarte: () => <div data-testid="bien-demarrer" />,
}))
vi.mock('@/auth/useProfileActivation', () => ({
  useProfileActivation: () => ({ hasMember: true }),
}))
vi.mock('@/components/atoms/Loader/FullScreenLoader', () => ({
  FullScreenLoader: () => <div data-testid="flag-loader" />,
}))
vi.mock('@chakra-ui/react', () => ({
  VStack: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

beforeEach(() => {
  flagOn = false
})

describe('AuthenticatedHomeContent', () => {
  it('keeps the current home while the flag is off', () => {
    render(<AuthenticatedHomeContent />)

    expect(screen.getByTestId('welcome')).toBeInTheDocument()
    expect(screen.queryByTestId('search-home')).not.toBeInTheDocument()
  })

  it('shows the empty search when the flag is on', () => {
    flagOn = true
    render(<AuthenticatedHomeContent />)

    expect(screen.getByTestId('search-home')).toBeInTheDocument()
    expect(screen.queryByTestId('welcome')).not.toBeInTheDocument()
  })

  it('waits for the flag instead of flashing one home then the other', () => {
    flagOn = undefined
    render(<AuthenticatedHomeContent />)

    expect(screen.getByTestId('flag-loader')).toBeInTheDocument()
    expect(screen.queryByTestId('welcome')).not.toBeInTheDocument()
    expect(screen.queryByTestId('search-home')).not.toBeInTheDocument()
  })
})
