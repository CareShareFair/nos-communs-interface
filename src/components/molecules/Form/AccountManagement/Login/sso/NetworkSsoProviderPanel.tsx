import { CustomSsoButton } from './CustomSsoButton'
import { ProConnectButton } from './ProConnectButton'
import type { SsoLoginOptionView } from './ssoProviderKind'
import { resolveSsoProviderKind } from './ssoProviderKind'

interface NetworkSsoProviderPanelProps {
  option: SsoLoginOptionView
  onClick: () => void
  loading?: boolean
  /** This provider is the method that succeeded last time on this browser. */
  lastUsed?: boolean
}

/**
 * Renders the right sign-in button for a discovered provider.
 *
 * Shared by /login (after email detection) and /login/:networkSlug (branded page) so both
 * screens can never drift on ProConnect's charter — the one place that decides which button
 * appears for a given option.
 */
export const NetworkSsoProviderPanel = ({
  option,
  onClick,
  loading,
  lastUsed,
}: NetworkSsoProviderPanelProps) => {
  if (resolveSsoProviderKind(option) === 'ProConnect') {
    return (
      <ProConnectButton
        onClick={onClick}
        loading={loading}
        lastUsed={lastUsed}
      />
    )
  }

  return (
    <CustomSsoButton
      displayName={option.displayName}
      onClick={onClick}
      loading={loading}
      lastUsed={lastUsed}
    />
  )
}
