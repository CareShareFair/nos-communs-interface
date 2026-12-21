import { DsfrConnectButton } from './DsfrConnectButton'

interface ProConnectButtonProps {
  onClick: () => void
  loading?: boolean
  lastUsed?: boolean
}

/** Official ProConnect sign-in button. Anatomy and charter live in DsfrConnectButton. */
export const ProConnectButton = ({
  onClick,
  loading,
  lastUsed,
}: ProConnectButtonProps) => (
  <DsfrConnectButton
    brand="ProConnect"
    onClick={onClick}
    loading={loading}
    lastUsed={lastUsed}
  />
)
