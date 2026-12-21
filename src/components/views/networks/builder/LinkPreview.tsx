import { Box } from '@chakra-ui/react'
import { Trans, useTranslation } from 'react-i18next'

import type { LinkDrag } from './useLinkDrag'

/**
 * Label following the pointer while a link is drawn: which community will become the
 * parent of which, or why the drop is refused.
 */
export const LinkPreview = ({
  drag,
  nameOf,
}: {
  drag: LinkDrag
  nameOf: (id: string) => string
}) => {
  const { t } = useTranslation()
  const { resolution } = drag

  return (
    <Box
      position="absolute"
      top={0}
      left={0}
      pointerEvents="none"
      zIndex={2}
      style={{
        transform: `translate(${drag.pointer.x + 16}px, ${drag.pointer.y + 16}px)`,
      }}
      // The graph layer has no width: size the label on its text, not on its parent.
      w="max-content"
      maxW="280px"
      px={3}
      py={1.5}
      rounded="lg"
      fontSize="xs"
      boxShadow="md"
      bg={resolution && !resolution.ok ? 'red.solid' : 'gray.900'}
      color="white"
      _dark={{
        bg: resolution && !resolution.ok ? 'red.solid' : 'gray.100',
        color: 'gray.900',
      }}
    >
      {!resolution && t('networks.show.builder.link.hint')}
      {resolution?.ok && (
        <Trans
          i18nKey="networks.show.builder.link.preview"
          values={{
            parent: nameOf(resolution.parentId),
            child: nameOf(resolution.childId),
          }}
          components={{ strong: <strong /> }}
        />
      )}
      {resolution &&
        !resolution.ok &&
        t(`networks.show.builder.link.refused.${resolution.reason}`)}
    </Box>
  )
}
