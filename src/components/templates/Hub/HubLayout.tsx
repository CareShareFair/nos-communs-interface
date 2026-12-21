import { Box, Container, Flex } from '@chakra-ui/react'
import React from 'react'

import { HubBreadcrumb } from './HubBreadcrumb'
import { HubBreadcrumbExtraProvider } from './hubBreadcrumbExtra'
import { HubWideLayoutProvider, useIsHubWide } from './hubWideLayout'

export type HubLayoutProps = {
  /**
   * Persistent space identity rendered above the content (e.g. the network
   * header). Stays mounted across section changes.
   */
  header?: React.ReactNode
  children: React.ReactNode
}

/**
 * Space chrome inside the content area: a breadcrumb, the space's identity header, then the
 * page.
 *
 * What is gone is the point of the whole change — the horizontal section nav, and the segmented
 * control that appeared beneath it on settings pages. Both now live in the one vertical rail
 * that `ContextualUserSpaceLayout` already mounts, so the content starts where the header ends
 * instead of ~250px down the page.
 *
 * It no longer takes a `nav`: the breadcrumb reads the rail directly, which is also what removed
 * the three per-space nav builders.
 */
export const HubLayout = ({ header, children }: HubLayoutProps) => {
  return (
    <HubBreadcrumbExtraProvider>
      <HubWideLayoutProvider>
        <HubLayoutFrame header={header}>{children}</HubLayoutFrame>
      </HubWideLayoutProvider>
    </HubBreadcrumbExtraProvider>
  )
}

/** A wide page (see useHubWideLayout) gets the whole width and no identity header. */
const HubLayoutFrame = ({ header, children }: HubLayoutProps) => {
  const wide = useIsHubWide()

  return (
    <Container
      maxW={wide ? 'none' : undefined}
      px={wide ? 0 : undefined}
      data-hub-wide={wide ? 'true' : undefined}
    >
      <Flex
        direction="column"
        gap={wide ? 3 : { base: 4, md: 6 }}
        align="stretch"
      >
        <Box>
          <HubBreadcrumb />
          {!wide && header}
        </Box>
        <Box flex="1" minW={0}>
          {children}
        </Box>
      </Flex>
    </Container>
  )
}
