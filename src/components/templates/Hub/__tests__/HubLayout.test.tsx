import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { HubLayout } from '../HubLayout'
import { useHubWideLayout } from '../hubWideLayout'

vi.mock('../HubBreadcrumb', () => ({
  HubBreadcrumb: () => <nav>breadcrumb</nav>,
}))

const WidePage = () => {
  useHubWideLayout()
  return <p>workspace</p>
}

const renderLayout = (page: React.ReactNode) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <HubLayout header={<h2>Le Cadran</h2>}>{page}</HubLayout>
    </ChakraProvider>
  )

describe('HubLayout', () => {
  it('frames ordinary pages with the space header', () => {
    renderLayout(<p>settings</p>)
    expect(
      screen.getByRole('heading', { name: 'Le Cadran' })
    ).toBeInTheDocument()
  })

  it('gives a wide page the whole width, without the space header', () => {
    renderLayout(<WidePage />)
    expect(
      screen.queryByRole('heading', { name: 'Le Cadran' })
    ).not.toBeInTheDocument()
    expect(screen.getByText('breadcrumb')).toBeInTheDocument()
    expect(
      screen.getByText('workspace').closest('[data-hub-wide="true"]')
    ).not.toBeNull()
  })
})
