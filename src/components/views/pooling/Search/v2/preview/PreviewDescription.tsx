import { Box, Button, Stack } from '@chakra-ui/react'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useLinkify } from '@/hooks/useLinkify'

type Props = {
  description: string
}

/** Lines shown before "See more". */
const CLAMPED_LINES = 10

/**
 * The material's description, as on its page (line breaks kept, links clickable), cut after
 * ten lines and faded out at the bottom while more is hidden. "See more" unfolds it in place:
 * the body scrolls under the footer, which stays put.
 */
export const PreviewDescription = ({ description }: Props) => {
  const { t } = useTranslation()
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [overflows, setOverflows] = useState(false)
  const content = useLinkify(description)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element || expanded) {
      return
    }
    const measure = () =>
      setOverflows(element.scrollHeight > element.clientHeight + 1)
    measure()
    if (typeof ResizeObserver === 'undefined') {
      return
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)

    return () => observer.disconnect()
  }, [description, expanded])

  const clamped = !expanded && overflows

  return (
    <Stack gap={1} align="flex-start">
      <Box
        ref={ref}
        id={id}
        whiteSpace="pre-line"
        overflowWrap="anywhere"
        color="fg.muted"
        maxH={expanded ? undefined : `calc(${CLAMPED_LINES} * 1lh)`}
        overflow="hidden"
        css={
          clamped
            ? {
                maskImage:
                  'linear-gradient(to bottom, black calc(100% - 3lh), transparent)',
              }
            : undefined
        }
      >
        {content}
      </Box>
      {(overflows || expanded) && (
        <Button
          variant="plain"
          size="xs"
          h="auto"
          px={0}
          color="fg.muted"
          textDecoration="underline"
          textUnderlineOffset="2px"
          _hover={{ color: 'fg' }}
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded
            ? t('pooling.search.v2.preview.description.less')
            : t('pooling.search.v2.preview.description.more')}
        </Button>
      )}
    </Stack>
  )
}
