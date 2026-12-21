'use client'

import React from 'react'

import { useBranding } from '@/contexts/BrandingContext'

interface LogoProps {
  rgb?: number[]
  width?: string
  /** Accessible name. Defaults to the brand name; pass "" where decorative. */
  alt?: string
}

/**
 * The brand mark: the network's own on a dedicated space, Communo's everywhere else.
 *
 * The accessible name follows the image. A territory's logo announced as "Communo" is the
 * same leak as the wrong picture, except only screen-reader users hear it — which makes it
 * the version that survives review. An explicit `alt` still wins, including `""` where the
 * mark sits next to the name it would otherwise repeat.
 *
 * Communo's own mark is the pinked wordmark rather than the flat yellow one it replaced. Yellow
 * on white measures 1.3:1 — a logo drawn and not seen — and the header was only ever white until
 * a network could choose its own page colour. The pink offset shadow is what carries the mark
 * across white, cream and anything a network picks.
 */
export const Logo = ({ width, alt }: LogoProps) => {
  const branding = useBranding()
  const src = branding?.logoUrl ?? '/illustrations/communo-mark.png'
  const name = alt ?? branding?.networkName ?? 'Communo'

  return (
    <img
      src={src}
      height={'auto'}
      width={width}
      alt={name}
      // A network logo is an arbitrary upload with an arbitrary aspect ratio, and the packaged
      // mark is a 4.2:1 raster rather than the SVG it used to be. Capping the height keeps a tall
      // logo from pushing the header open; `object-fit` keeps either from being squashed to fit.
      style={{ maxHeight: '40px', objectFit: 'contain' }}
    />
  )
}
