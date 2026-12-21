import { Box, Button, Text } from '@chakra-ui/react'
import { type ReactNode, useState } from 'react'
import { LuChevronUp } from 'react-icons/lu'

import { RESULTS_COLUMN_ID } from './layoutIds'

/** Height of the folded sheet: the handle and the first row, the map above stays usable. */
export const SHEET_FOLDED_HEIGHT = 200

type Props = {
  /** "5 results", on the handle. */
  countLabel: string
  children: ReactNode
}

/**
 * The results over the mobile map: a sheet folded at the bottom (~200 px) that unfolds to 70 %
 * of the map. Its handle is a button (`aria-expanded`) named by the count; the rows scroll inside
 * the sheet, so every result stays reachable without the map.
 */
export const MobileMapSheet = ({ countLabel, children }: Props) => {
  const [expanded, setExpanded] = useState(false)
  // The results column of the page (one layout at a time): a page change scrolls it to the top.
  const panelId = RESULTS_COLUMN_ID

  return (
    <Box
      position="absolute"
      insetX={0}
      bottom={0}
      zIndex={2}
      height={expanded ? '70%' : `${SHEET_FOLDED_HEIGHT}px`}
      display="flex"
      flexDirection="column"
      bg="bg.panel"
      roundedTop="3xl"
      borderTopWidth="2px"
      borderColor="border.muted"
      boxShadow="lg"
      transition="height 0.25s ease"
      data-testid="search-map-sheet"
      data-expanded={expanded}
    >
      <Button
        variant="plain"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setExpanded((open) => !open)}
        flexDirection="column"
        gap={1}
        height="auto"
        minH="14"
        pt={2}
        pb={1.5}
        w="full"
        rounded="none"
        roundedTop="3xl"
        color="fg"
      >
        <Box aria-hidden w="10" h="1.5" rounded="full" bg="border.emphasized" />
        <Text
          as="span"
          display="inline-flex"
          alignItems="center"
          gap={1.5}
          fontFamily="heading"
          fontWeight="bold"
          textStyle="md"
        >
          {countLabel}
          <Box
            as="span"
            display="inline-flex"
            transform={expanded ? 'rotate(180deg)' : undefined}
            transition="transform 0.2s"
          >
            <LuChevronUp aria-hidden />
          </Box>
        </Text>
      </Button>
      <Box
        id={panelId}
        flex="1"
        minH={0}
        overflowY="auto"
        px={4}
        pb={4}
        css={{ overscrollBehavior: 'contain' }}
      >
        {children}
      </Box>
    </Box>
  )
}
