import { Box, Link as ChakraLink, Span, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

import { LastUsedBadge } from '../LastUsedBadge'
import { ComingSoonBadge } from './ComingSoonBadge'
import { FRANCE_CONNECT_LOGO, PRO_CONNECT_LOGO } from './dsfrConnectLogos'

export type DsfrConnectBrand = 'FranceConnect' | 'ProConnect'

/**
 * Per-brand values transcribed from the DSFR source
 * (src/dsfr/component/connect/style/{module,setting}) — the paddings and logo box are not
 * arbitrary: the left padding is "button padding (0.75em) + logo width + gap (0.25em)", so a
 * wrong value crops or shifts the trademark.
 */
const BRANDS: Record<
  DsfrConnectBrand,
  { logo: string; logoWidth: string; paddingLeft: string; aboutUrl: string }
> = {
  FranceConnect: {
    logo: FRANCE_CONNECT_LOGO,
    logoWidth: '2.5em',
    paddingLeft: '4em',
    aboutUrl: 'https://franceconnect.gouv.fr/',
  },
  ProConnect: {
    logo: PRO_CONNECT_LOGO,
    logoWidth: '3.4375em',
    paddingLeft: '4.4375em',
    aboutUrl: 'https://proconnect.gouv.fr/',
  },
}

interface DsfrConnectButtonProps {
  brand: DsfrConnectBrand
  /** Absent = not wired on this instance: renders disabled with a "coming soon" badge. */
  onClick?: () => void
  loading?: boolean
  /** This is the method that succeeded last time on this browser (see lastLoginMethod). */
  lastUsed?: boolean
}

/**
 * Official FranceConnect / ProConnect button, following the DSFR `fr-connect` component
 * (https://www.systeme-de-design.gouv.fr/.../boutons-franceconnect-et-proconnect).
 *
 * The charter is strict and non-negotiable, so this component reproduces it exactly rather than
 * approximating it:
 *  - a group wrapper holding the button AND the mandatory information link;
 *  - two stacked lines: "S'identifier avec" (translatable, never reworded) then the brand name
 *    (never translated);
 *  - the official logo as a ::before background, at the DSFR's own size and offsets;
 *  - blue-france colours (#000091, hover #1212ff, active #2323ff), identical in light and dark
 *    mode — the DSFR has no dark variant for this button;
 *  - square corners, which means overriding this project's global button recipe.
 *
 * The information link is part of the component, not decoration: the charter requires it.
 */
export const DsfrConnectButton = ({
  brand,
  onClick,
  loading,
  lastUsed,
}: DsfrConnectButtonProps) => {
  const { t } = useTranslation()
  const { logo, logoWidth, paddingLeft, aboutUrl } = BRANDS[brand]
  const comingSoon = onClick === undefined
  const aboutLabel = t('login.sso.connect.about', { brand })

  return (
    <Stack gap={2} align="center" w="full">
      {/* Positioning context for the pastille; inline-block so it hugs the button. */}
      <Box position="relative" display="inline-block">
        {/* Exclusive by construction: an unwired provider cannot have been used. */}
        {comingSoon ? <ComingSoonBadge /> : lastUsed ? <LastUsedBadge /> : null}
        <Button
          type="button"
          onClick={onClick}
          loading={loading}
          disabled={comingSoon}
          position="relative"
          display="flex"
          flexDirection="column"
          alignItems="flex-start"
          justifyContent="center"
          h="auto"
          minH="auto"
          // DSFR: padding 0.625em 0.75em 0.625em <brand left padding>
          pt="0.625em"
          pb="0.625em"
          pr="0.75em"
          pl={paddingLeft}
          // The global button recipe rounds every Button (borderRadius "l3"); the charter wants
          // square corners, so it has to be overridden explicitly.
          borderRadius="0"
          bg="sso.proConnect.bg"
          color="sso.proConnect.fg"
          _hover={comingSoon ? undefined : { bg: 'sso.proConnect.hoverBg' }}
          _active={comingSoon ? undefined : { bg: 'sso.proConnect.activeBg' }}
          _disabled={{
            bg: 'sso.connect.disabledBg',
            color: 'sso.connect.disabledFg',
          }}
          _focusVisible={{
            outline: '2px solid',
            outlineColor: 'sso.proConnect.fg',
            outlineOffset: '2px',
          }}
          // DSFR renders the logo as a ::before background image, sized 2.5em/3.4375em × 3em and
          // vertically centred with a -1.5em margin.
          _before={{
            content: '""',
            display: 'block',
            position: 'absolute',
            top: '50%',
            left: '0.75em',
            width: logoWidth,
            height: '3em',
            marginTop: '-1.5em',
            backgroundImage: logo,
            backgroundRepeat: 'no-repeat',
            backgroundPosition: '50% 50%',
            backgroundSize: `${logoWidth} 3em`,
          }}
        >
          <Span
            display="block"
            fontSize="1.0625em"
            lineHeight="1"
            whiteSpace="nowrap"
          >
            {t('login.sso.connect.login')}
          </Span>
          <Span
            display="block"
            fontSize="1.125em"
            lineHeight="1"
            fontWeight="bold"
            whiteSpace="nowrap"
          >
            {brand}
          </Span>
        </Button>
      </Box>

      {comingSoon ? null : (
        <Box as="p">
          <ChakraLink
            href={aboutUrl}
            target="_blank"
            rel="noopener"
            // DSFR spells the new-window hint in the title attribute.
            title={`${aboutLabel} - ${t('login.sso.newWindow')}`}
            fontSize="sm"
            textDecoration="underline"
            color="sso.proConnect.link"
          >
            {aboutLabel}
          </ChakraLink>
        </Box>
      )}
    </Stack>
  )
}
