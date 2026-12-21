import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { PreviewToolbar } from '../PreviewToolbar'
import { claimSearchReturn } from '../searchReturn'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

// The link of the routing shim needs Next's router; a plain anchor is enough here.
vi.mock('@/routing', () => ({
  Link: ({
    to,
    children,
    ...props
  }: { to: string; children: React.ReactNode } & Record<string, unknown>) => (
    <a
      href={to}
      {...props}
      onClick={(event) => {
        event.preventDefault()
        ;(props.onClick as ((e: unknown) => void) | undefined)?.(event)
      }}
    >
      {children}
    </a>
  ),
}))

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  })
})

beforeEach(() => {
  window.sessionStorage.clear()
  window.history.replaceState(null, '', '/pooling?q=chaise&preview=chaise')
})

const renderToolbar = (isMobile = false) => {
  const onClose = vi.fn()
  render(
    <PreviewToolbar
      slug="chaise"
      href="/pooling/chaise?qty=2"
      onClose={onClose}
      isMobile={isMobile}
    />
  )
  return { onClose }
}

describe('Preview toolbar (COM-285)', () => {
  it('closes the preview', async () => {
    const { onClose } = renderToolbar()

    await userEvent.click(
      screen.getByRole('button', { name: 'pooling.search.v2.preview.close' })
    )

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('expands into the material page and leaves the way back to the search', async () => {
    renderToolbar()
    const expand = screen.getByRole('link', {
      name: 'pooling.search.v2.preview.fullPage',
    })
    expect(expand).toHaveAttribute('href', '/pooling/chaise?qty=2')

    await userEvent.click(expand)

    expect(claimSearchReturn('chaise')).toMatchObject({
      slug: 'chaise',
      url: '/pooling?q=chaise&preview=chaise',
    })
  })

  it('offers the full page through a single link, so the keyboard stops once on it', () => {
    renderToolbar()

    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(1)
    // Its icon is decorative: the words name the link.
    expect(links[0].querySelector('svg')).toHaveAttribute('aria-hidden')
  })

  it('keeps the same two actions on the bottom sheet', () => {
    renderToolbar(true)

    expect(
      screen.getByRole('button', { name: 'pooling.search.v2.preview.close' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'pooling.search.v2.preview.fullPage' })
    ).toBeInTheDocument()
  })
})
