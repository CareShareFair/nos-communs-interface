import { Box } from '@chakra-ui/react'

import { paletteFromString } from './categoryTreeUtils'

export const CategoryMonogram = ({
  name,
  seed,
  size = '26px',
  rounded = 'md',
}: {
  name: string
  /** Stable color source (slug preferred over IRI) */
  seed: string
  size?: string
  rounded?: string
}) => (
  <Box
    colorPalette={paletteFromString(seed)}
    bg="colorPalette.subtle"
    color="colorPalette.fg"
    rounded={rounded}
    w={size}
    h={size}
    display="grid"
    placeItems="center"
    fontSize="xs"
    fontWeight="extrabold"
    flexShrink={0}
    aria-hidden
  >
    {name.trim().charAt(0).toUpperCase()}
  </Box>
)
