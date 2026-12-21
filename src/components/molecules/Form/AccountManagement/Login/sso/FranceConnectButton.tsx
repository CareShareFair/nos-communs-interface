import { DsfrConnectButton } from './DsfrConnectButton'

interface FranceConnectButtonProps {
  /** Omit while no FranceConnect broker is configured: renders disabled + "coming soon". */
  onClick?: () => void
  loading?: boolean
}

/**
 * Official FranceConnect sign-in button.
 *
 * Rendered as a full DSFR button rather than a small pill alongside Google/Microsoft: the
 * charter forbids re-cropping the logo or shrinking the button, so a pill would be a trademark
 * violation even in its disabled state.
 *
 * Note that FranceConnect is a CITIZEN identity scheme. Authenticating public agents with it is
 * outside its intended scope and needs a separate DINUM authorization — hence no alias by
 * default (see socialProvidersUtils).
 */
export const FranceConnectButton = ({
  onClick,
  loading,
}: FranceConnectButtonProps) => (
  <DsfrConnectButton
    brand="FranceConnect"
    onClick={onClick}
    loading={loading}
  />
)
