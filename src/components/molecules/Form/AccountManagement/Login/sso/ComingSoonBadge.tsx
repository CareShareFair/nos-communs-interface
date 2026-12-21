import { Badge } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

/**
 * "Coming soon" pastille for a provider that is visible but not wired yet.
 *
 * Absolutely positioned and overlapping the top-right corner of its control, so it reads as a
 * sticker on the button rather than part of its label — which also keeps it out of the button's
 * own text flow, and therefore out of its accessible name.
 *
 * The parent must establish a positioning context (`position="relative"`) and must not clip
 * overflow, otherwise the pastille gets cut off.
 */
export const ComingSoonBadge = () => {
  const { t } = useTranslation()

  return (
    <Badge
      position="absolute"
      top="0"
      right="0"
      transform="translate(35%, -45%)"
      zIndex="1"
      size="sm"
      variant="solid"
      colorPalette="brand"
      borderRadius="full"
      px={2}
      fontSize="10px"
      textTransform="uppercase"
      letterSpacing="0.04em"
      boxShadow="sm"
      // Purely informative decoration on an already-disabled control.
      aria-hidden="true"
      pointerEvents="none"
    >
      {t('login.sso.comingSoon')}
    </Badge>
  )
}
