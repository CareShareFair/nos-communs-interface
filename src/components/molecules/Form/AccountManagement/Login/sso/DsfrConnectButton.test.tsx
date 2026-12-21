import { screen } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

vi.mock('react-i18next', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-i18next')>()
  return {
    ...actual,
    useTranslation: () => ({
      t: (key: string, options?: Record<string, unknown>) =>
        options?.brand ? `${key}:${String(options.brand)}` : key,
    }),
  }
})

beforeEach(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
})

import { DsfrConnectButton } from './DsfrConnectButton'
import { FRANCE_CONNECT_LOGO, PRO_CONNECT_LOGO } from './dsfrConnectLogos'

/**
 * Charter-compliance guards. These assert the parts of the DSFR spec that a theme change, a
 * button-recipe change or a well-meaning refactor would silently break — the reason the two
 * buttons exist as their own component rather than inline styles.
 */
describe('DsfrConnectButton', () => {
  it('exposes "sign in with <brand>" as its accessible name, without an aria-label', () => {
    // The name must be computed from the visible text: an aria-label would drift from the
    // translated wording, which the charter forbids reworking.
    render(<DsfrConnectButton brand="ProConnect" onClick={() => {}} />)

    const button = screen.getByRole('button')
    expect(button).toHaveAccessibleName(/login\.sso\.connect\.login/)
    expect(button).toHaveAccessibleName(/ProConnect/)
    expect(button).not.toHaveAttribute('aria-label')
  })

  it('never translates the brand name', () => {
    render(<DsfrConnectButton brand="FranceConnect" onClick={() => {}} />)

    expect(screen.getByText('FranceConnect')).toBeInTheDocument()
  })

  it('renders the mandatory information link in a new tab with rel=noopener', () => {
    render(<DsfrConnectButton brand="ProConnect" onClick={() => {}} />)

    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', 'https://proconnect.gouv.fr/')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link.getAttribute('rel')).toContain('noopener')
    // DSFR carries the new-window hint in the title attribute.
    expect(link.getAttribute('title')).toContain('login.sso.newWindow')
  })

  it('points FranceConnect at its own information URL', () => {
    render(<DsfrConnectButton brand="FranceConnect" onClick={() => {}} />)

    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      'https://franceconnect.gouv.fr/'
    )
  })

  it('does not round its corners, despite the global button recipe', () => {
    render(<DsfrConnectButton brand="ProConnect" onClick={() => {}} />)

    expect(screen.getByRole('button')).toHaveStyle({ borderRadius: '0' })
  })

  it('is a type=button, so a form submit can never trigger it by accident', () => {
    render(<DsfrConnectButton brand="ProConnect" onClick={() => {}} />)

    expect(screen.getByRole('button')).toHaveAttribute('type', 'button')
  })

  it('uses the official logo assets, not a look-alike', () => {
    // Guards against someone re-drawing the trademark: both data URIs must come from the
    // verbatim DSFR copies.
    expect(PRO_CONNECT_LOGO).toContain('data:image/svg+xml')
    expect(PRO_CONNECT_LOGO).toContain("viewBox='0 0 55 48'")
    expect(FRANCE_CONNECT_LOGO).toContain("viewBox='0 0 40 48'")
    expect(PRO_CONNECT_LOGO).not.toBe(FRANCE_CONNECT_LOGO)
  })

  it('renders disabled with a coming-soon note, and no dead information link, when unwired', () => {
    render(<DsfrConnectButton brand="FranceConnect" />)

    expect(screen.getByRole('button')).toBeDisabled()
    expect(screen.getByText('login.sso.comingSoon')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
