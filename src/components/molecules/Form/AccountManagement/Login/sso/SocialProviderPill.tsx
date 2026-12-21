import { Box, Button, IconButton } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Tooltip } from '@/components/ui/tooltip'

import { LastUsedBadge } from '../LastUsedBadge'

interface SocialProviderPillProps {
  /** Brand name, shown verbatim — never translated, like "ProConnect". */
  label: string
  icon: ReactNode
  /** Absent handler = provider not wired on this instance → rendered as "coming soon". */
  onClick?: () => void
  loading?: boolean
  /** This is the method that succeeded last time on this browser (see lastLoginMethod). */
  lastUsed?: boolean
}

/**
 * Icon-only provider button, so a row of providers costs one line instead of a stack of
 * full-width buttons.
 *
 * Dropping the visible label moves the whole burden onto `aria-label`: a bare icon has no
 * accessible name at all, and the tooltip alone would leave keyboard and screen-reader users
 * with an unidentifiable button. The label therefore names the action ("Continue with Google"),
 * not just the brand, and the tooltip repeats it for sighted pointer users.
 *
 * An unwired provider gets `aria-disabled` rather than `disabled`. A truly disabled button is
 * neither focusable nor hoverable, which here would mean an unlabelled icon nobody can inspect;
 * this way it stays reachable, is announced as unavailable, and its tooltip explains why. It
 * carries no click handler, so activating it does nothing.
 */
export const SocialProviderPill = ({
  label,
  icon,
  onClick,
  loading,
  lastUsed,
}: SocialProviderPillProps) => {
  const { t } = useTranslation()
  const comingSoon = onClick === undefined

  const accessibleName = comingSoon
    ? t('login.sso.provider.comingSoon', { brand: label })
    : lastUsed
      ? t('login.sso.provider.continueLastUsed', { brand: label })
      : t('login.sso.provider.continue', { brand: label })

  // Nos Communs patch (15 December 2026): a wired provider is a full-width button that says
  // its action in words ("Continuer avec Google"). An icon alone is a riddle for a first-time
  // visitor of 70; the "coming soon" icon stays as it was.
  if (!comingSoon) {
    return (
      <Box position="relative" width="full">
        {lastUsed ? <LastUsedBadge asDot /> : null}
        <Button
          type="button"
          variant="outline"
          width="full"
          minH="48px"
          onClick={onClick}
          loading={loading}
          bg="sso.pill.bg"
          borderWidth="1px"
          borderColor="sso.pill.border"
          _hover={{ bg: 'sso.pill.hoverBg' }}
          _focusVisible={{
            outline: '2px solid',
            outlineColor: 'colorPalette.focusRing',
            outlineOffset: '2px',
          }}
        >
          {icon}
          {accessibleName}
        </Button>
      </Box>
    )
  }

  return (
    <Tooltip content={accessibleName} showArrow openDelay={200}>
      {/* The wrapper is both the tooltip trigger and the positioning context: the dot overlaps
          the button's corner, so the button itself must not be the overflow boundary. */}
      <Box position="relative" display="inline-flex">
        {lastUsed && !comingSoon ? <LastUsedBadge asDot /> : null}
        <IconButton
          type="button"
          variant="outline"
          aria-label={accessibleName}
          aria-disabled={comingSoon ? true : undefined}
          onClick={onClick}
          loading={loading}
          boxSize="44px"
          borderRadius="full"
          bg="sso.pill.bg"
          borderWidth="1px"
          borderColor="sso.pill.border"
          fontSize="18px"
          opacity={comingSoon ? 0.45 : undefined}
          cursor={comingSoon ? 'not-allowed' : 'pointer'}
          _hover={comingSoon ? {} : { bg: 'sso.pill.hoverBg' }}
          _focusVisible={{
            outline: '2px solid',
            outlineColor: 'colorPalette.focusRing',
            outlineOffset: '2px',
          }}
        >
          {icon}
        </IconButton>
      </Box>
    </Tooltip>
  )
}
