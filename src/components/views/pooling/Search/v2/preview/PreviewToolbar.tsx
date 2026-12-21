import { HStack, Link as ChakraLink } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuChevronsDown, LuChevronsRight, LuMaximize2 } from 'react-icons/lu'

import { IconButton } from '@/components/ui/icon-button'
import { Tooltip } from '@/components/ui/tooltip'
import { Link } from '@/routing'

import { rememberSearchReturn } from './searchReturn'

type Props = {
  /** Slug previewed: the page the expand action opens. */
  slug: string
  /** Material page URL of the expand action (`materialLink`). */
  href: string
  onClose: () => void
  /** Bottom sheet: the close chevrons point down. */
  isMobile: boolean
}

const iconButtonProps = {
  variant: 'ghost',
  size: 'sm',
  minW: '9',
  minH: '9',
  rounded: 'md',
  color: 'fg.muted',
  _hover: { bg: 'bg.muted', color: 'fg' },
  _focusVisible: {
    outline: '2px solid',
    outlineColor: 'fg',
    outlineOffset: '2px',
  },
} as const

/**
 * The sober bar pinned on top of the preview, Notion-style (COM-285): close the panel
 * (chevrons towards the edge it slides to) and expand it into the material page. The expand
 * action is a single link, its icon decorative beside its words, so the keyboard stops once
 * on it. Escape also closes: the drawer handles it.
 */
export const PreviewToolbar = ({ slug, href, onClose, isMobile }: Props) => {
  const { t } = useTranslation()
  const closeLabel = t('pooling.search.v2.preview.close')

  return (
    <HStack
      gap={0.5}
      px={2}
      py={{ base: 1, md: 1.5 }}
      bg="bg.panel"
      borderBottomWidth="1px"
      borderColor="border.muted"
      flexShrink={0}
      data-testid="search-preview-toolbar"
    >
      <Tooltip content={closeLabel} openDelay={400}>
        <IconButton
          {...iconButtonProps}
          aria-label={closeLabel}
          onClick={onClose}
          data-testid="search-preview-close"
        >
          {isMobile ? <LuChevronsDown /> : <LuChevronsRight />}
        </IconButton>
      </Tooltip>
      <ChakraLink
        asChild
        ms="auto"
        px={2}
        minH="9"
        gap={2}
        rounded="md"
        textStyle="sm"
        color="fg.muted"
        textDecoration="underline"
        textUnderlineOffset="3px"
        _hover={{ color: 'fg', bg: 'bg.muted' }}
        _focusVisible={iconButtonProps._focusVisible}
        data-testid="search-preview-expand"
      >
        <Link to={href} onClick={(event) => rememberSearchReturn(slug, event)}>
          <LuMaximize2 aria-hidden />
          {t('pooling.search.v2.preview.fullPage')}
        </Link>
      </ChakraLink>
    </HStack>
  )
}
