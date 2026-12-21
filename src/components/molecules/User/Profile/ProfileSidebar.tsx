import { Box, BoxProps, Flex, VStack } from '@chakra-ui/react'
import React from 'react'

import { UserMenu } from '@/components/molecules/Menu/UserMenu'
import { ContextRail } from '@/components/navigation/ContextRail'
import type { NavRail } from '@/components/navigation/nav.types'
import { useContextRail } from '@/components/navigation/useContextRail'
import { useColorModeValue } from '@/components/ui/color-mode'
import { useSidebarState } from '@/stores/sidebarStore'

import { SidebarCollapseButton } from './SidebarCollapseButton'
import { SidebarSupportSection } from './SidebarSupportSection'
import { PEEK_TRANSITION_MS, useSidebarPeek } from './useSidebarPeek'

// Constants for sidebar widths
const SIDEBAR_EXPANDED_WIDTH = 64 // 256px (w-64)
const SIDEBAR_COLLAPSED_WIDTH = 16 // 64px (w-16)
// Gap between the peeking panel and the header above it, the window's foot below it.
const PEEK_INSET = '8px'
const PANEL_TRANSITION = ['width', 'top', 'bottom', 'box-shadow']
  .map((property) => `${property} ${PEEK_TRANSITION_MS}ms ease-in-out`)
  .join(', ')

interface DesktopSidebarProps extends BoxProps {
  rail: NavRail
}

/**
 * Two boxes, neither of which ever changes how it is positioned:
 *
 * - the **slot** is sticky under the header and reserves the rail's width in the layout —
 *   narrow when collapsed, wide when pinned;
 * - the **panel** is the same element in every state, absolutely placed inside the slot. When
 *   the collapsed rail peeks, only its width changes, so it unfolds over the content.
 *
 * The previous version switched the panel from sticky to absolute on hover and laid a sibling
 * "hover zone" under it: the pointer crossed from the zone to the panel during the transition,
 * the zone reported a leave, and the panel folded back for good.
 */
const DesktopSidebar: React.FC<DesktopSidebarProps> = ({ rail, ...rest }) => {
  const { isCollapsed } = useSidebarState()
  const { isPeeking, isRaised, onMenuOpenChange, peekProps } =
    useSidebarPeek(isCollapsed)

  const bgColor = useColorModeValue('white', 'gray.900')
  const borderColor = useColorModeValue('gray.200', 'gray.700')
  const peekBgColor = useColorModeValue('white', 'gray.800')

  // What the contents draw: icons only, unless pinned open or peeking.
  const narrow = isCollapsed && !isPeeking
  const slotWidth = isCollapsed
    ? SIDEBAR_COLLAPSED_WIDTH
    : SIDEBAR_EXPANDED_WIDTH

  return (
    <Box
      position="sticky"
      top={20}
      h="calc(100vh - 80px)"
      w={slotWidth}
      minW={slotWidth}
      flexShrink={0}
      transition="width 0.15s ease-in-out, min-width 0.15s ease-in-out"
      // Above page-level sticky bars, which bleed to the full viewport width so they read
      // as headers rather than as floating cards. Their background must pass *behind* the
      // rail, not across it.
      // Raised until the panel has folded back, not just while it peeks.
      zIndex={isRaised ? 1100 : 3}
      // On the slot, which spans the full height and contains the panel: the floating panel's
      // margins then stay "inside", instead of folding it under a pointer resting at its edge.
      {...peekProps}
      {...rest}
    >
      <Box
        position="absolute"
        // Peeking, it floats like a drawer, clear of the header and of the window's foot;
        // pinned, it is part of the page and runs its full height.
        top={isPeeking ? PEEK_INSET : 0}
        bottom={isPeeking ? PEEK_INSET : 0}
        left={0}
        w={narrow ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_EXPANDED_WIDTH}
        overflow="hidden"
        bg={isPeeking ? peekBgColor : bgColor}
        borderRightWidth="1px"
        borderColor={borderColor}
        // An outline rather than top and bottom borders: a border would push the contents down.
        outline={isPeeking ? '1px solid' : 'none'}
        outlineColor={borderColor}
        outlineOffset="-1px"
        borderTopRightRadius={isPeeking ? 'xl' : undefined}
        borderBottomRightRadius={isPeeking ? 'xl' : undefined}
        boxShadow={isPeeking ? '2xl' : 'none'}
        transition={PANEL_TRANSITION}
      >
        {/* The contents keep their place while the frame above insets them: what was under the
            pointer when the peek began is still under it once the panel has unfolded. */}
        <Box
          position="absolute"
          top={isPeeking ? `-${PEEK_INSET}` : 0}
          bottom={isPeeking ? `-${PEEK_INSET}` : 0}
          left={0}
          right={0}
          display="flex"
          flexDirection="column"
          transition={PANEL_TRANSITION}
        >
          {/* Collapse button header: kept over the narrow rail while peeking, for the same reason. */}
          <Flex
            w={isCollapsed ? SIDEBAR_COLLAPSED_WIDTH : 'full'}
            justify={isCollapsed ? 'center' : 'flex-end'}
            p={2}
            mb={1}
            flexShrink={0}
          >
            <SidebarCollapseButton />
          </Flex>

          {/* Which object the rail below belongs to — and the way to another one. */}
          <Box flexShrink={0} pb={3} px={2}>
            <UserMenu
              variant="rail"
              collapsed={narrow}
              onOpenChange={onMenuOpenChange}
            />
          </Box>

          {/* One level, and one only: sections, then the door out. */}
          <VStack align="stretch" gap={0} flex={1} minH={0} overflow="hidden">
            <ContextRail rail={rail} collapsed={narrow} />
          </VStack>

          {/* Support section, pinned below the rail rather than pushed off by it. */}
          <Box flexShrink={0}>
            <SidebarSupportSection isCollapsed={narrow} />
          </Box>
        </Box>
      </Box>
    </Box>
  )
}

/**
 * The application's one navigation surface.
 *
 * It used to carry three "single door" entries — the object's own surfaces lived in a
 * horizontal tab bar above the content, on top of which settings added a second bar, on top of
 * which long pages added anchors. Four rows before anything a member came for, none of them
 * stable from page to page.
 *
 * Now the rail carries the work and the door at its foot swaps it for the settings rail. The
 * contents come from {@link useContextRail}, which reads the URL rather than the stored
 * context — so a link straight into another network's materials shows that network's rail.
 *
 * Below `md` this renders nothing: the mobile drawer carries the same rail (see
 * `MobileBottomNav`), instead of the search strip that used to sit *underneath* the content.
 */
export const ProfileSidebar = () => {
  const rail = useContextRail()

  return <DesktopSidebar display={{ base: 'none', md: 'block' }} rail={rail} />
}
