import { Box, Flex, Grid, HStack } from '@chakra-ui/react'
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'

import { MobileMapSheet } from './MobileMapSheet'
import { StickyToolbar } from './StickyToolbar'
import { HEADER_HEIGHT, stickyClearanceCss } from './toolbar'

type Props = {
  /** The active filters, scrolling sideways. */
  chips: ReactNode
  actions: ReactNode
  filters: ReactNode
  count: ReactNode
  viewSwitch: ReactNode
  list: ReactNode
  /** The map of the map view; the grid view has none. */
  map: ReactNode | null
  /** "5 results", on the handle of the sheet over the map. */
  countLabel: string
}

/**
 * Below the fixed header (5rem) and above the bottom navigation (120 px + the safe area): the
 * height the map view fills.
 */
const MOBILE_SHELL_HEIGHT =
  'calc(100dvh - 5rem - 120px - env(safe-area-inset-bottom))'

/** Height of the first toolbar row (chips and save), its padding above and the gap below. */
const FIRST_ROW_HEIGHT = '2.75rem'
const TOOLBAR_PADDING = '0.625rem'

/**
 * Where the toolbar sticks: its first row (chips and save) slides under the fixed header, so
 * only "Filters · N results · view" stays on screen while the rows scroll.
 */
const MOBILE_STICKY_TOP = `calc(${HEADER_HEIGHT} - ${FIRST_ROW_HEIGHT} - 2 * ${TOOLBAR_PADDING})`

/**
 * Mobile page: the toolbar over the rows (grid view, the second row sticky under the header),
 * or over a full-screen map with the rows in a sheet sliding over it (map view).
 *
 * The toolbar keeps both rows filled: the active filter chips scrolling sideways and save on
 * the first, "Filters · N", the count and the view switch on the next; with no chip, the count
 * moves up beside save. The count only moves on the grid, so its live region stays mounted.
 */
export const MobileSearchLayout = ({
  chips,
  actions,
  filters,
  count,
  viewSwitch,
  list,
  map,
  countLabel,
}: Props) => {
  const chipsRow = useRef<HTMLDivElement>(null)
  const [hasChips, setHasChips] = useState(true)

  // The chips render nothing without an active filter: read it from the DOM after each render.
  useLayoutEffect(() => {
    setHasChips((chipsRow.current?.childElementCount ?? 0) > 0)
  })

  return (
    <Flex
      direction="column"
      {...(map === null
        ? { minH: 'calc(100dvh - 5rem)' }
        : { height: MOBILE_SHELL_HEIGHT, minH: '28rem' })}
    >
      <StickyToolbar top={MOBILE_STICKY_TOP}>
        <Grid
          data-testid="mobile-search-toolbar"
          data-chips={hasChips ? '' : undefined}
          templateColumns="auto 1fr auto"
          templateRows={`${FIRST_ROW_HEIGHT} auto`}
          templateAreas={
            hasChips
              ? '"chips chips actions" "filters count view"'
              : '"count count actions" "filters . view"'
          }
          alignItems="center"
          columnGap={2}
          rowGap={TOOLBAR_PADDING}
          px={4}
          py={TOOLBAR_PADDING}
        >
          <HStack
            ref={chipsRow}
            gridArea="chips"
            display={hasChips ? 'flex' : 'none'}
            gap={1.5}
            minW={0}
            overflowX="auto"
            css={{ scrollbarWidth: 'none' }}
          >
            {chips}
          </HStack>
          <Box gridArea="actions">{actions}</Box>
          <Box gridArea="filters">{filters}</Box>
          <Box
            gridArea="count"
            minW={0}
            justifySelf={hasChips ? 'center' : 'start'}
          >
            {count}
          </Box>
          <Box gridArea="view">{viewSwitch}</Box>
        </Grid>
      </StickyToolbar>
      {map === null ? (
        <Box flex="1" px={4} pt={3} pb={8} css={stickyClearanceCss}>
          {list}
        </Box>
      ) : (
        <Box flex="1" minH={0} position="relative">
          <Box position="absolute" inset={0}>
            {map}
          </Box>
          <MobileMapSheet countLabel={countLabel}>{list}</MobileMapSheet>
        </Box>
      )}
    </Flex>
  )
}
