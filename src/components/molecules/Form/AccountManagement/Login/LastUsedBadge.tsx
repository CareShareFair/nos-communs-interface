import { Badge, Box } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

interface LastUsedBadgeProps {
  /**
   * Renders a bare dot instead of the wording, for controls too small to carry a label — the
   * icon-only provider buttons. The meaning then lives in the button's accessible name, which
   * is why the dot itself is hidden from assistive technology.
   */
  asDot?: boolean
}

/**
 * "Last used" pastille shown on the sign-in control that succeeded last time on this browser
 * (see lastLoginMethod.ts). Same anatomy as ComingSoonBadge — absolutely positioned over the
 * top-right corner of its control — so the two read as one family of stickers; green instead of
 * yellow because it is a positive hint, not a limitation.
 *
 * The parent must establish a positioning context (`position="relative"`) and must not clip
 * overflow. Never rendered together with ComingSoonBadge: an unwired provider cannot have been
 * used.
 */
export const LastUsedBadge = ({ asDot = false }: LastUsedBadgeProps = {}) => {
  const { t } = useTranslation()

  if (asDot) {
    return (
      <Box
        position="absolute"
        top="0"
        right="0"
        transform="translate(25%, -25%)"
        zIndex="1"
        boxSize="11px"
        borderRadius="full"
        bg="green.solid"
        borderWidth="2px"
        borderColor="bg.canvas"
        aria-hidden="true"
        pointerEvents="none"
      />
    )
  }

  return (
    <Badge
      position="absolute"
      top="0"
      right="0"
      // Nos Communs : décalé vers le haut seulement (il dépassait à droite et élargissait la page).
      transform="translate(0, -50%)"
      zIndex="1"
      size="sm"
      variant="solid"
      colorPalette="green"
      borderRadius="full"
      px={2}
      fontSize="10px"
      textTransform="uppercase"
      letterSpacing="0.04em"
      boxShadow="sm"
      pointerEvents="none"
    >
      {t('login.lastUsed')}
    </Badge>
  )
}
