import { Link } from '@chakra-ui/react'
import type { ReactNode } from 'react'

/**
 * The in-app `/terms` and `/privacy` routes redirect to the marketing site in the reader's
 * language (see `app/_lib/legalRedirect.ts`). Opened in a new tab: both links sit in forms
 * the reader must not lose.
 */
const LegalLink = ({
  href,
  children,
}: {
  href: string
  children?: ReactNode
}) => (
  <Link
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    textDecoration="underline"
    colorPalette="brand"
  >
    {children}
  </Link>
)

/** `components` map for a `<Trans>` whose copy uses `<termsLink>` and `<privacyLink>`. */
export const legalLinkComponents = {
  termsLink: <LegalLink href="/terms" />,
  privacyLink: <LegalLink href="/privacy" />,
}
