import { Box } from '@chakra-ui/react'
import dynamic from 'next/dynamic'

import type { SearchMapProps } from './SearchMap'

/** The map library (~1 MB) needs a browser: loaded on the client, once the map view is shown. */
export const LazySearchMap = dynamic<SearchMapProps>(
  () => import('./SearchMap').then((module) => module.SearchMap),
  {
    ssr: false,
    loading: () => (
      <Box width="full" height="full" bg="bg.muted" aria-hidden="true" />
    ),
  }
)
