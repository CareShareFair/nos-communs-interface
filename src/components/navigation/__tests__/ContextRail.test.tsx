import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import React from 'react'
import { LuBox, LuSettings } from 'react-icons/lu'
import { describe, expect, it, vi } from 'vitest'

import { ContextRail } from '../ContextRail'
import type { NavRail } from '../nav.types'

vi.mock('@/routing', () => ({
  useLocation: () => ({ pathname: '/c/amicale/materials' }),
  Link: ({
    to,
    children,
    ...rest
  }: React.PropsWithChildren<{ to: string } & Record<string, unknown>>) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}))

const rail: NavRail = {
  sections: [
    {
      key: 'main',
      entries: [
        {
          key: 'materials',
          label: 'Matériel',
          icon: LuBox,
          to: '/c/amicale/materials',
        },
      ],
    },
    {
      key: 'more',
      entries: [
        {
          key: 'members',
          label: 'Membres',
          icon: LuBox,
          to: '/c/amicale/members',
        },
      ],
    },
  ],
  door: {
    key: 'settings',
    label: 'Réglages',
    icon: LuSettings,
    to: '/c/amicale/settings',
    mode: 'settings',
  },
}

const renderRail = (collapsed: boolean) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <ContextRail rail={rail} collapsed={collapsed} />
    </ChakraProvider>
  )

describe('ContextRail', () => {
  it('draws no rule between untitled sections when unfolded, as before', () => {
    const { container } = renderRail(false)
    expect(container.querySelector('[role="separator"], hr')).toBeNull()
  })

  it('rules off the sections and names the icon-only links when narrow', () => {
    const { container } = renderRail(true)
    expect(container.querySelector('[role="separator"], hr')).not.toBeNull()
    expect(screen.getByRole('link', { name: 'Membres' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Réglages' })).toBeInTheDocument()
  })
})
