import { useCallback, useEffect, useRef, useState } from 'react'

import { PostHogService } from '@/services/tracking'

import type { SsoLoginOptionView } from './sso/ssoProviderKind'
import { extractEmailDomain } from './sso/ssoUtils'
import { useSsoEmailDiscovery } from './sso/useSsoEmailDiscovery'
import { useVisibleSsoLoginOption } from './sso/useVisibleSsoLoginOption'

interface UseLoginSsoOptionArgs {
  /** False while the OTP step is showing: discovery must be paused. */
  enabled: boolean
}

interface UseLoginSsoOptionResult {
  /**
   * Provider bound to the typed email's domain, already passed through the State-SSO feature
   * gate — null reads as "this domain has no SSO", whatever the real reason.
   */
  option: SsoLoginOptionView | null
  /** Domain the option was resolved for, feeding the recognition notice. */
  detectedDomain: string | null
  /** Fired on every keystroke in the email field. */
  onEmailChange: (email: string) => void
}

/**
 * Live SSO discovery for the generic login form.
 *
 * Purely ADDITIVE: a detected provider joins the "or continue with" list next to Google, it
 * never replaces the password form or gates any step. That is the whole design of the generic
 * screen — email + password always work, SSO is one more door.
 */
export function useLoginSsoOption({
  enabled,
}: UseLoginSsoOptionArgs): UseLoginSsoOptionResult {
  const { discover, option: discovered } = useSsoEmailDiscovery({ enabled })
  // Gated BEFORE anything derives from it: with the flag off, a ProConnect option must be
  // indistinguishable from "no SSO here".
  const option = useVisibleSsoLoginOption(discovered)

  const [detectedDomain, setDetectedDomain] = useState<string | null>(null)
  const lastEmailRef = useRef('')
  // The login screen runs before authentication, so the State-SSO flag can only be evaluated
  // from what the visitor typed. Only the domain is sent, and only when it changes, because
  // each call triggers a flag refetch.
  const flagDomainRef = useRef<string | null>(null)

  // Captured when the option resolves rather than read during render: the notice must show the
  // domain the answer is about, not whatever the field contains a few keystrokes later.
  useEffect(() => {
    setDetectedDomain(option ? extractEmailDomain(lastEmailRef.current) : null)
  }, [option])

  const onEmailChange = useCallback(
    (email: string) => {
      lastEmailRef.current = email
      const domain = extractEmailDomain(email)
      if (domain && domain !== flagDomainRef.current) {
        flagDomainRef.current = domain
        PostHogService.setEmailDomainForFlags(email)
      }
      discover(email)
    },
    [discover]
  )

  return { option, detectedDomain, onEmailChange }
}
