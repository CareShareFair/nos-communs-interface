import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import type { ReactNode } from 'react'

import 'react-toastify/dist/ReactToastify.css'
import '@/style/index.scss'

import { brandRampCssVariables } from '@/theme/brandRamp'
import { neutralRampCss } from '@/theme/neutralRamp'

import { origineApi } from '@/nosCommuns/preconnexion'

import { currentNetworkBranding } from './_lib/networkBranding'
import { SITE_URL } from './_lib/site'
import { Providers } from './providers'

/**
 * Heading font, self-hosted from a local woff2 (`app/fonts/`) via `next/font/local`
 * so the dev server and `next build` work fully offline — no build-time fetch to
 * Google Fonts (which broke `next dev`/`next build` when the container can't reach
 * fonts.googleapis.com over IPv6). Exposed as the `--font-bricolage` CSS variable,
 * consumed by the Chakra `heading` token (`src/theme/tokens/fonts.ts`). Variable font.
 */
const bricolage = localFont({
  src: './fonts/BricolageGrotesque.woff2',
  display: 'swap',
  variable: '--font-bricolage',
})

/**
 * Default site metadata (It. 9 / SEO). `metadataBase` resolves relative OG/canonical
 * URLs; the `title.template` lets pages set just their own segment. Per-page and
 * data-driven `generateMetadata` (dynamic routes) is the iterative next step.
 */
/**
 * Site metadata, per request.
 *
 * On a dedicated space every user-visible name is the territory's: the browser tab, the
 * PWA install prompt, the home-screen icon. A tab reading "Communo" while the page wears a
 * territory's colours is the same leak as the wrong logo, only harder to notice — and it is
 * the one that survives on someone's phone home screen long after the demo.
 *
 * `manifest` is left at the shared one when there is no branding. A per-tenant manifest route
 * is the honest next step for the install prompt's own name and icons; the tab title and the
 * apple-touch icon already follow here.
 */
export async function generateMetadata(): Promise<Metadata> {
  const branding = await currentNetworkBranding()

  if (branding === null) {
    return {
      metadataBase: new URL(SITE_URL),
      title: {
        default: 'Communo — le partage de matériel entre voisins et collectifs',
        template: '%s · Communo',
      },
      description:
        'Communo facilite le partage et la location de matériel au sein de communautés et de réseaux.',
      manifest: '/manifest.json',
      icons: { apple: '/logo192.png' },
      openGraph: {
        type: 'website',
        siteName: 'Communo',
        locale: 'fr_FR',
        url: SITE_URL,
      },
      twitter: { card: 'summary_large_image' },
    }
  }

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: branding.networkName,
      template: `%s · ${branding.networkName}`,
    },
    manifest: '/manifest.json',
    // `faviconUrl`, never `logoUrl`. Both are the network's, and only one is square: the header
    // logo is the composed lockup, and a 4:1 image asked to be a tab icon or a home-screen icon
    // is cropped to its middle by the browser. The API answers this with the uploaded favicon
    // when there is one and the square mark otherwise, so it is always the right shape.
    icons: branding.faviconUrl
      ? { icon: branding.faviconUrl, apple: branding.faviconUrl }
      : { apple: '/logo192.png' },
    openGraph: {
      type: 'website',
      siteName: branding.networkName,
      locale: 'fr_FR',
    },
    twitter: { card: 'summary_large_image' },
  }
}

/**
 * `themeColor` paints the mobile browser chrome and the PWA splash screen, so it is the one
 * piece of branding that shows up *outside* the page. Left at Communo's yellow on a
 * territory's domain, it frames every screenshot taken on a phone.
 */
export async function generateViewport(): Promise<Viewport> {
  const branding = await currentNetworkBranding()

  return {
    width: 'device-width',
    initialScale: 1,
    themeColor: branding?.primaryColor ?? '#ffde59',
  }
}

/**
 * Phase-1 lift-and-shift: the app is a pure client-only SPA (the `Providers`
 * tree renders `null` on the server and mounts on the client). Opt the whole
 * tree out of static generation so `next build` never runs the static export
 * pass — which renders client `ssr: false` boundaries in a worker with a null
 * React dispatcher and crashes (e.g. Chakra's `FullScreenLoader` fallback on
 * `/auth/callback`). Inherited by all nested segments. Real SSR/SSG returns
 * per-route in It. 9 by overriding this on indexable pages.
 */
export const dynamic = 'force-dynamic'

/**
 * Root layout (Server Component). Owns `<html>`/`<body>`, global styles and the
 * head metadata previously declared in `index.html`. All app behavior lives in
 * the client `Providers` tree. `suppressHydrationWarning` is required by
 * next-themes, which sets the color-mode class on `<html>` before hydration.
 */
export default async function RootLayout({
  children,
}: {
  children: ReactNode
}) {
  const branding = await currentNetworkBranding()
  const brandRamp = brandRampCssVariables(
    branding?.primaryColor,
    branding?.primaryTextColor
  )
  // The neutral surfaces: the page, its cards, its chrome and the eleven greys of every label on
  // it. Unlike the brand ramp these arrive as whole rules rather than declarations, because there
  // is one set per colour mode and the selector is what tells them apart.
  const neutralRamp = neutralRampCss(
    branding?.backgroundColorLight,
    branding?.backgroundColorDark
  )
  // The only escape that matters inside a <style>: nothing else can leave the element, and a
  // network writing `</style><script>` would otherwise be writing markup rather than CSS.
  const customCss = (branding?.customCss ?? '').replaceAll(
    '</style',
    '<\\/style'
  )

  const apiOrigine = origineApi(process.env.NEXT_PUBLIC_API_URL)

  return (
    <html lang="fr" className={bricolage.variable} suppressHydrationWarning>
      <head>
        {/* Nos Communs (lot E) : connexion à l'API préparée dès le début du chargement. */}
        {apiOrigine && (
          <>
            <link rel="preconnect" href={apiOrigine} crossOrigin="anonymous" />
            <link rel="dns-prefetch" href={apiOrigine} />
          </>
        )}
        {/*
          The brand ramp and the neutral surfaces, inlined ahead of every stylesheet so the first
          paint is already the territory's. These custom properties are what the theme's `brand.*`
          and `gray.*` tokens read; with none of them set, each token falls back to its Communo
          shade and this tag renders empty. There is no client-side equivalent that does not flash.

          The neutral half carries its own selectors — `:root,.light` and `.dark` — because a
          network chooses one page colour per colour mode, and which one applies is decided by a
          class on `<html>` that this HTML is written before.
        */}
        {(brandRamp !== '' || neutralRamp !== '') && (
          <style
            // Both values are built from hexes we parsed ourselves — the two derivations return
            // `#rrggbb` strings or nothing at all — so no attacker-controlled text reaches the
            // stylesheet, whatever an admin typed into either picker.
            dangerouslySetInnerHTML={{
              __html: `${brandRamp === '' ? '' : `:root{${brandRamp}}`}${neutralRamp}`,
            }}
          />
        )}
        {/*
          The network's own CSS, last so it wins, and only ever its own: this whole document is
          served from that network's host, and the API answers with the branding of the door the
          request came through — there is no argument by which one network could ask for
          another's, nor any on the shared platform, where this is null.

          Unlike the ramp above, this text is written by a person rather than derived from a
          parsed hex. It is a stylesheet, not markup: it cannot open a tag, and the one thing it
          could do — close this one — is why `</style` is neutralised below. What remains is
          what CSS can always do to a page it is part of, which is what the network asked for.
        */}
        {customCss !== '' && (
          <style dangerouslySetInnerHTML={{ __html: customCss }} />
        )}
      </head>
      <body>
        <Providers branding={branding}>{children}</Providers>
      </body>
    </html>
  )
}
