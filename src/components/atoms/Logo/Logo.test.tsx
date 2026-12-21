import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Logo } from '@/components/atoms/Logo/Logo'
import {
  BrandingProvider,
  type NetworkBranding,
} from '@/contexts/BrandingContext'

const VILLE_X: NetworkBranding = {
  networkSlug: 'ville-x',
  networkName: 'Ville X',
  logoUrl: 'https://api.ville-x.espaces.communo.app/media/images/abc',
  faviconUrl: 'https://api.ville-x.espaces.communo.app/media/images/ghi',
  customCss: null,
  primaryColor: '#1A66FF',
  primaryTextColor: null,
  backgroundColorLight: null,
  backgroundColorDark: null,
  canonicalUrl: null,
}

const renderLogo = (branding: NetworkBranding | null, alt?: string) =>
  render(
    <BrandingProvider branding={branding}>
      <Logo alt={alt} />
    </BrandingProvider>
  )

describe('Logo', () => {
  it('shows Communo on the shared platform', () => {
    renderLogo(null)

    const logo = screen.getByAltText('Communo')
    expect(logo).toHaveAttribute('src', '/illustrations/communo-mark.png')
  })

  it("shows the network's own mark on a dedicated space", () => {
    renderLogo(VILLE_X)

    expect(screen.getByAltText('Ville X')).toHaveAttribute(
      'src',
      VILLE_X.logoUrl
    )
  })

  /**
   * A territory's logo announced as "Communo" is the same leak as the wrong picture, except
   * only screen-reader users hear it — which is what makes it the version that survives review.
   */
  it('announces the network name, not the platform name', () => {
    renderLogo(VILLE_X)

    expect(screen.queryByAltText('Communo')).toBeNull()
  })

  it('falls back to the packaged mark when the network has no logo', () => {
    renderLogo({ ...VILLE_X, logoUrl: null })

    // The picture is Communo's, but the name is still the territory's: it is their space.
    expect(screen.getByAltText('Ville X')).toHaveAttribute(
      'src',
      '/illustrations/communo-mark.png'
    )
  })

  it('lets an explicit alt win, including the decorative empty string', () => {
    const { container } = renderLogo(VILLE_X, '')

    expect(container.querySelector('img')).toHaveAttribute('alt', '')
  })
})
