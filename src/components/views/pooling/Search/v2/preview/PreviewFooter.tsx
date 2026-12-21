import { Button, HStack, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { Link } from '@/routing'

import { BOOK_CTA_BUTTON_PROPS, previewCtaLabel } from './bookCta'
import type { PreviewCta } from './previewUtils'
import { rememberSearchReturn } from './searchReturn'

type Props = {
  /** Slug previewed: the page remembers where to come back to. */
  slug: string
  /** Material page URL the action opens (`materialLink`). */
  href: string
  cta: PreviewCta
  priceLabel: string | null
}

/**
 * Price reminder and the main action, pinned under the preview. The action opens the material
 * page, where the booking happens: a booking action opens it on the period step, filled with
 * the search's dates and the quantity picked here (COM-274). "Retour" there comes back to
 * this preview (COM-285).
 */
export const PreviewFooter = ({ slug, href, cta, priceLabel }: Props) => {
  const { t } = useTranslation()
  const label = previewCtaLabel(cta, t)

  return (
    <HStack width="full" gap={3} align="center">
      {priceLabel && (
        <Stack gap={0} flexShrink={0}>
          <Text textStyle="xs" color="fg.muted">
            {t('pooling.search.v2.preview.footer.price')}
          </Text>
          <Text fontFamily="heading" fontWeight="extrabold" textStyle="lg">
            {priceLabel}
          </Text>
        </Stack>
      )}
      {label ? (
        <Button
          asChild
          flex="1"
          minH="12"
          whiteSpace="normal"
          textAlign="center"
          {...BOOK_CTA_BUTTON_PROPS}
        >
          <Link
            to={href}
            onClick={(event) => rememberSearchReturn(slug, event)}
          >
            {label}
          </Link>
        </Button>
      ) : (
        <Text flex="1" textStyle="sm" color="fg.muted">
          {t('pooling.search.v2.preview.cta.unavailable')}
        </Text>
      )}
    </HStack>
  )
}
