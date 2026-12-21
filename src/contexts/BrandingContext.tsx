'use client'

import { createContext, type ReactNode, useContext } from 'react'

/**
 * The identity of the dedicated space the browser is standing on, or null on the shared
 * platform.
 *
 * Resolved once on the server (`app/_lib/networkBranding.ts`) and handed down, rather than
 * fetched again on the client: the colours are already painted into the first HTML, and a
 * second lookup would only give the logo a chance to arrive late and pop in.
 */
export interface NetworkBranding {
  networkSlug: string
  networkName: string
  logoUrl: string | null
  /** The browser-tab icon, painted into the document head by the root layout. */
  faviconUrl: string | null
  primaryColor: string | null
  /** The label tone chosen for `primaryColor`, or null to derive the best-scoring one. */
  primaryTextColor: string | null
  /**
   * The page behind everything, one colour per colour mode, or null for Communo's own.
   *
   * Every other neutral surface — cards, header, borders, muted labels — is derived from
   * these two in `theme/neutralRamp.ts`, so this is the whole of what travels.
   */
  backgroundColorLight: string | null
  backgroundColorDark: string | null
  /** The network's own stylesheet, painted into the document head by the root layout. */
  customCss: string | null
  /**
   * The address the space answers on, or null while none serves. A browser standing anywhere
   * else — the conventional subdomain, once the customer's own domain serves — is handed over.
   */
  canonicalUrl: string | null
}

const BrandingContext = createContext<NetworkBranding | null>(null)

export const BrandingProvider = ({
  branding,
  children,
}: {
  branding: NetworkBranding | null
  children: ReactNode
}) => (
  <BrandingContext.Provider value={branding}>
    {children}
  </BrandingContext.Provider>
)

/**
 * Null means the shared platform — wear Communo's identity. Callers treat it as a fallback,
 * never as an error: it is by far the common case.
 */
export const useBranding = (): NetworkBranding | null =>
  useContext(BrandingContext)
