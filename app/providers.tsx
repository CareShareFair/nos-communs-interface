'use client'

import { ApolloProvider } from '@apollo/client/react'
import { ScrollToTop } from '@utils/ScrollToTop'
import { NuqsAdapter } from 'nuqs/adapters/next/app'
import type { PostHogConfig } from 'posthog-js'
import { PostHogProvider } from 'posthog-js/react'
import { type ReactNode, useEffect, useState } from 'react'
import { CookiesProvider } from 'react-cookie'
import { I18nextProvider } from 'react-i18next'

import { client } from '@/apollo/main/client'
import { AuthProvider } from '@/auth/AuthProvider'
import { TermsAcceptanceGate } from '@/auth/TermsAcceptanceGate'
import { CanonicalSpaceRedirect } from '@/auth/CanonicalSpaceRedirect'
import { DevProfiler } from '@/components/molecules/DevProfiler'
import { ColorModeProvider } from '@/components/ui/color-mode'
import {
  BrandingProvider,
  type NetworkBranding,
} from '@/contexts/BrandingContext'
import { Provider as ChakraProvider } from '@/components/ui/provider'
import { isPostHogEnabled, posthogHost, posthogKey } from '@/config/posthog'
import { DevProfilerProvider } from '@/contexts/DevProfilerContext'
import { SwitchContextProvider } from '@/contexts/SwitchContextContext'
import { appEnvironment } from '@/services/tracking/analyticsGroups'
import { isAdminPath, sanitizePostHogEvent } from '@/services/tracking/privacy'
import i18n, { chargerAnglais } from '@/translations'

import { AppSkeleton } from './_lib/AppSkeleton'
import { HtmlLangSync } from './_lib/HtmlLangSync'
import { PostHogAdminReplayGuard } from './_lib/PostHogAdminReplayGuard'
import { PostHogPageview } from './_lib/PostHogPageview'
import { WebVitals } from './_lib/WebVitals'

/**
 * Client provider tree for the Next.js App Router — mirrors `src/app/RootShell.tsx`
 * plus the outer `CookiesProvider`/`PostHogProvider` from `src/index.tsx`.
 *
 * Client-only mount gate: the providers (and the whole app) read browser APIs at
 * init time — `DevProfilerProvider` reads `document.cookie`, OIDC/Apollo read
 * `localStorage`, `ScrollToTop`/`AuthProvider` use routing hooks. During the
 * lift-and-shift phase the app stays a pure SPA: we render a static `AppSkeleton`
 * on the server and mount the real tree on the client. The first client render
 * matches the server (both the skeleton), so there is no hydration mismatch.
 * This is the minimal `ClientOnly` boundary;
 * per-page `dynamic(..., { ssr: false })` and real SSR come later (It. 2 / It. 9).
 *
 * It. 1 completes the tree: `AuthProvider`/`ScrollToTop`/`DevProfiler` now import
 * routing/env via `@/routing` + `@/config/env`, which resolve to `next/navigation`
 * and `process.env.NEXT_PUBLIC_*` under Next.
 */
/**
 * `before_send` is the single gate every PostHog payload goes through, autocapture and error
 * reports included: it enforces the person-property allowlist, strips personal keys and masks
 * error messages (see privacy.ts).
 * Replays keep typed values masked; that default is spelled out because the privacy policy
 * relies on it. Whether a replay is recorded at all is a setting of the PostHog project, not of
 * this file — except in the admin area, which is never recorded.
 */
const posthogOptions: Partial<PostHogConfig> = {
  api_host: posthogHost,
  before_send: (result) => sanitizePostHogEvent(result),
  session_recording: { maskAllInputs: true },
  // A page opened straight on `/admin` never starts the recorder. This module is evaluated once
  // per page load, so the value is the landing URL; `PostHogAdminReplayGuard` takes over for the
  // navigations that follow, in and out.
  disable_session_recording:
    typeof window !== 'undefined' && isAdminPath(window.location.pathname),
  // Error tracking: uncaught errors and unhandled rejections become `$exception` events,
  // masked by `before_send` like everything else.
  capture_exceptions: true,
  // Every event says which deployment sent it: dev and preprod share the product's project,
  // and the dashboards keep `app_env = production` only.
  loaded: (client) => {
    client.register({ app_env: appEnvironment(window.location.hostname) })
  },
}

/**
 * `ColorModeProvider` (next-themes) is hoisted ABOVE the client-only mount gate
 * so it renders on the server: its anti-flash `<script>` lands in the SSR HTML and
 * hydrates normally. Rendered only on the client (inside the gate), the script is
 * created during a client render, which React 19 never executes → console warning.
 * The `ColorModeProvider` nested inside Chakra (`provider.tsx`) detects this parent
 * via context and becomes a no-op passthrough, so there is no duplicate script.
 */
export const Providers = ({
  branding,
  children,
}: {
  branding: NetworkBranding | null
  children: ReactNode
}) => {
  return (
    // Above the client-only mount gate: the branding is already resolved on the server, so
    // components can read it on their very first render instead of waiting for an effect.
    <BrandingProvider branding={branding}>
      <ColorModeProvider>
        <ClientProviders>{children}</ClientProviders>
      </ColorModeProvider>
    </BrandingProvider>
  )
}

const ClientProviders = ({ children }: { children: ReactNode }) => {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    // Nos Communs (lot C1) : l'anglais est téléchargé à part ; pour qui lit en anglais, garder
    // le squelette le temps de ce téléchargement plutôt que d'afficher du français puis de
    // basculer (et d'avoir des textes restés en français).
    if (i18n.language?.startsWith('en')) {
      void chargerAnglais().finally(() => setMounted(true))
    } else {
      setMounted(true)
    }
  }, [])
  // Server render + first client render (mounted === false) paint the static
  // shell so the page is never blank before hydration. Both render the same
  // markup, so there is no hydration mismatch. Replaced once the client mounts.
  if (!mounted) return <AppSkeleton />

  const tree = (
    <ChakraProvider>
      <ApolloProvider client={client}>
        <SwitchContextProvider>
          <AuthProvider>
            <I18nextProvider i18n={i18n}>
              <HtmlLangSync />
              <CanonicalSpaceRedirect />
              <DevProfilerProvider>
                <ScrollToTop />
                <DevProfiler />
                <PostHogAdminReplayGuard />
                <PostHogPageview />
                <WebVitals />
                {children}
                <TermsAcceptanceGate />
              </DevProfilerProvider>
            </I18nextProvider>
          </AuthProvider>
        </SwitchContextProvider>
      </ApolloProvider>
    </ChakraProvider>
  )

  return (
    <NuqsAdapter>
      <CookiesProvider>
        {isPostHogEnabled ? (
          <PostHogProvider apiKey={posthogKey} options={posthogOptions}>
            {tree}
          </PostHogProvider>
        ) : (
          tree
        )}
      </CookiesProvider>
    </NuqsAdapter>
  )
}
