import { Box, Flex, Separator, Text } from '@chakra-ui/react'
import React from 'react'
import { LuArrowLeft, LuChevronRight } from 'react-icons/lu'

import { useColorModeValue } from '@/components/ui/color-mode'
import { Link, useLocation } from '@/routing'

import type { NavRail, NavSection } from './nav.types'
import { resolveActiveEntry } from './navUtils'
import { RailEntry } from './RailEntry'

/**
 * The rail's contents: a way back in, the sections, and the door out at the foot.
 *
 * The whole redesign is visible in what is *absent* — there is no second level here, and no
 * horizontal bar above the content. A section that would need children is a mode, reached by
 * the door, which replaces this rail rather than adding a row to it.
 *
 * The three bands are laid out as a column with only the middle one scrolling: the settings
 * rail lists every object one administers and is routinely taller than the viewport, and a
 * door that scrolls away is a door nobody finds.
 */
export const ContextRail = ({
  rail,
  collapsed = false,
}: {
  rail: NavRail
  collapsed?: boolean
}) => {
  const location = useLocation()
  const active = resolveActiveEntry(rail.sections, location.pathname)

  const doorBorder = useColorModeValue('gray.200', 'gray.700')
  const doorActiveBg = useColorModeValue('purple.100', 'purple.900')
  const backBg = useColorModeValue('gray.50', 'gray.800')

  const doorIsActive = rail.door
    ? location.pathname.split('/').includes('settings')
    : false

  return (
    <Flex direction="column" h="full" minH={0}>
      {rail.backLink ? (
        <Box flexShrink={0}>
          <Link to={rail.backLink.to} style={{ textDecoration: 'none' }}>
            <Flex
              align="center"
              gap={2.5}
              // Same geometry at both widths, as in `RailEntry`: the icon stays on the axis.
              mx={2}
              mb={2}
              px="15px"
              h="40px"
              borderRadius="lg"
              borderWidth="1px"
              borderColor={doorBorder}
              bg={backBg}
              justify="flex-start"
              _hover={{ borderColor: 'brand.400' }}
            >
              <LuArrowLeft size={15} style={{ flexShrink: 0 }} />
              {collapsed ? null : (
                <Box minW={0}>
                  <Text fontSize="sm" fontWeight="semibold" truncate>
                    {rail.backLink.label}
                  </Text>
                </Box>
              )}
            </Flex>
          </Link>
        </Box>
      ) : null}

      <Box flex="1" minH={0} overflowY="auto" overflowX="hidden">
        {rail.sections.map((section, index) => (
          <RailSection
            key={section.key}
            section={section}
            first={index === 0}
            collapsed={collapsed}
            activeKey={active?.key}
          />
        ))}
      </Box>

      {rail.door ? (
        <Box pt={3} flexShrink={0}>
          <Link
            to={rail.door.to}
            // Narrow, the icon is the whole link: its name is the label it hides.
            aria-label={collapsed ? rail.door.label : undefined}
            style={{ textDecoration: 'none' }}
          >
            <Flex
              align="center"
              gap={3}
              mx={2}
              px="13px"
              h="40px"
              borderRadius="lg"
              borderWidth="1px"
              borderColor={doorIsActive ? 'purple.400' : doorBorder}
              bg={doorIsActive ? doorActiveBg : undefined}
              justify="flex-start"
              _hover={{ borderColor: 'purple.400' }}
            >
              {rail.door.icon ? (
                <rail.door.icon size={18} style={{ flexShrink: 0 }} />
              ) : null}
              {collapsed ? null : (
                <>
                  <Text fontSize="sm" fontWeight="semibold" flex="1" truncate>
                    {rail.door.label}
                  </Text>
                  <LuChevronRight size={14} />
                </>
              )}
            </Flex>
          </Link>
        </Box>
      ) : null}
    </Flex>
  )
}

/**
 * One block of the rail: an optional caption, then its entries.
 *
 * Nothing folds here any more. The settings rail used to list every object one administers,
 * folded, until it turned out that a rail full of other objects' settings is a directory, not a
 * navigation — the way to another network is the switcher at the rail's head.
 */
const RailSection = ({
  section,
  first,
  collapsed,
  activeKey,
}: {
  section: NavSection
  first: boolean
  collapsed: boolean
  activeKey?: string
}) => (
  <Box>
    {/* The caption keeps its height when narrow — a rule stands in for it — so that unfolding
        the rail does not push the entries down from under the pointer. */}
    {section.label ? (
      <Flex
        position="relative"
        align="flex-end"
        h={first ? '29px' : '37px'}
        px={5}
        pb={1.5}
      >
        <Text
          fontSize="10px"
          lineHeight="15px"
          fontWeight="bold"
          letterSpacing="0.1em"
          textTransform="uppercase"
          color="fg.subtle"
          truncate
          visibility={collapsed ? 'hidden' : 'visible'}
        >
          {section.label}
        </Text>
        {collapsed && !first ? (
          <Separator position="absolute" left={3} right={3} top="50%" />
        ) : null}
      </Flex>
    ) : first ? null : (
      // Narrow, a rule tells the groups apart; unfolded, only their spacing does. The height
      // is the same either way, so unfolding does not shift the entries under the pointer.
      <Flex h="17px" align="center" mx={3}>
        {collapsed ? <Separator flex="1" /> : null}
      </Flex>
    )}

    {section.entries.map((entry) => (
      <RailEntry
        key={entry.key}
        entry={entry}
        active={entry.key === activeKey}
        collapsed={collapsed}
      />
    ))}
  </Box>
)
