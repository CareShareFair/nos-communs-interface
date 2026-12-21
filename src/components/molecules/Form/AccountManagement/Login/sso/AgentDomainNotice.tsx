import { Box } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import type { SsoProviderKind } from './ssoProviderKind'

interface AgentDomainNoticeProps {
  /** Domain recognized as belonging to an organization, e.g. "bplc.bzh". Null = nothing to say. */
  domain: string | null
  /**
   * Which provider claimed the domain. "Public-sector address" wording only makes sense for
   * ProConnect — a private company on a custom OIDC connector gets neutral copy.
   */
  kind: SsoProviderKind
}

/**
 * Confirms to the user that the address they typed is recognized as an organization's.
 *
 * The container stays MOUNTED even when there is nothing to announce, and only its text
 * changes: mounting and unmounting a live region on every keystroke either loses announcements
 * or spams them, depending on the screen reader.
 */
export const AgentDomainNotice = ({ domain, kind }: AgentDomainNoticeProps) => {
  const { t } = useTranslation()
  const messageKey =
    kind === 'ProConnect'
      ? 'login.sso.agentDomain.notice'
      : 'login.sso.agentDomain.organizationNotice'

  return (
    <Box role="status" aria-live="polite" aria-atomic="true">
      {domain ? (
        <Box
          bg="sso.notice.bg"
          borderWidth="1px"
          borderColor="sso.notice.border"
          color="sso.notice.fg"
          borderRadius="10px"
          px="14px"
          py="10px"
          fontSize="13px"
          lineHeight="1.4"
          textAlign="center"
        >
          {t(messageKey, { domain: `@${domain}` })}
        </Box>
      ) : null}
    </Box>
  )
}
