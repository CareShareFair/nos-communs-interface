import { Box, Flex, Grid, HStack } from '@chakra-ui/react'
import type { ReactNode } from 'react'

import { RESULTS_COLUMN_ID } from './layoutIds'
import { StickyToolbar } from './StickyToolbar'
import { stickyClearanceCss } from './toolbar'

type Props = {
  sort: ReactNode
  viewSwitch: ReactNode
  count: ReactNode
  chips: ReactNode
  actions: ReactNode
  facets: ReactNode
  list: ReactNode
  /** The map of the map view; the grid view has none. */
  map: ReactNode | null
}

/**
 * Desktop page: one toolbar row — the sort, the view switch, the count, the active filters,
 * then save (and share, in its menu) at the end, sticky under the header — over the facet
 * column and the results. Grid view: the results take the rest of the width and the page
 * scrolls under the toolbar. Map view: the page fits the viewport
 * under the header; facets, a ~420 px column of rows (each scrolling on its own) and the map
 * filling the rest.
 */
export const DesktopSearchLayout = ({
  sort,
  viewSwitch,
  count,
  chips,
  actions,
  facets,
  list,
  map,
}: Props) => {
  const toolbar = (
    <StickyToolbar>
      <HStack gap={3} wrap="wrap" px={6} py={3} minH="14">
        {sort}
        {viewSwitch}
        {count}
        {chips}
        <Box ms="auto">{actions}</Box>
      </HStack>
    </StickyToolbar>
  )

  if (map === null) {
    return (
      <Flex direction="column" minH="calc(100vh - 5rem)">
        {toolbar}
        <Grid
          flex="1"
          templateColumns={{
            md: '15rem minmax(0, 1fr)',
            lg: '17.5rem minmax(0, 1fr)',
          }}
          alignItems="start"
        >
          {facets}
          <Box px={6} pt={4} pb={10} minW={0} css={stickyClearanceCss}>
            {list}
          </Box>
        </Grid>
      </Flex>
    )
  }

  return (
    <Flex direction="column" height="calc(100dvh - 5rem)" minH="30rem">
      {toolbar}
      <Grid
        flex="1"
        minH={0}
        templateColumns={{
          md: '15rem 20rem minmax(0, 1fr)',
          lg: '17.5rem 26.25rem minmax(0, 1fr)',
        }}
      >
        {facets}
        <Box
          id={RESULTS_COLUMN_ID}
          minW={0}
          minH={0}
          overflowY="auto"
          px={4}
          pt={4}
          pb={6}
          css={{ scrollbarWidth: 'thin', overscrollBehavior: 'contain' }}
        >
          {list}
        </Box>
        <Box minW={0} minH={0} p={3} ps={0}>
          <Box
            height="full"
            rounded="3xl"
            overflow="hidden"
            borderWidth="2px"
            borderColor="border.muted"
          >
            {map}
          </Box>
        </Box>
      </Grid>
    </Flex>
  )
}
