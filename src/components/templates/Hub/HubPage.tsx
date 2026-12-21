import { Box, Flex, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { LuArrowLeft } from 'react-icons/lu'

import { H2 } from '@/components/atoms/Heading'
import { Meta } from '@/components/atoms/Meta/Meta'
import { Link } from '@/routing'

import { type HubCrumb, useHubCrumbs } from './hubBreadcrumbExtra'

export type HubPageProps = {
  title: string
  /** Browser tab title; defaults to `title`. */
  metaTitle?: string
  description?: string
  /** Action buttons rendered next to the page title. */
  actions?: React.ReactNode
  /**
   * Trail appended to the hub breadcrumb for pages deeper than a section
   * (a record sheet, its journal…). The last crumb is the page itself.
   */
  crumbs?: HubCrumb[]
  /** "Retour à…" link rendered above the title on deep pages. */
  backTo?: { label: string; to: string }
  /**
   * Keeps the title for the browser tab and breadcrumb but skips the H2 block —
   * for pages whose content opens with its own (possibly editable) heading.
   */
  hideHeading?: boolean
  children: React.ReactNode
}

/** Standard hub page scaffold: meta, heading, description and stacked cards. */
export const HubPage = ({
  title,
  metaTitle,
  description,
  actions,
  crumbs,
  backTo,
  hideHeading = false,
  children,
}: HubPageProps) => {
  useHubCrumbs(crumbs)

  return (
    <>
      <Meta title={metaTitle ?? title} />
      {backTo && (
        <Box mb={3}>
          <Link to={backTo.to}>
            <Flex
              as="span"
              display="inline-flex"
              align="center"
              gap={1.5}
              fontSize="sm"
              fontWeight="medium"
              color="fg.muted"
              _hover={{ color: 'fg' }}
            >
              <LuArrowLeft size={15} />
              {backTo.label}
            </Flex>
          </Link>
        </Box>
      )}
      <Flex
        justify="space-between"
        align={{ base: 'stretch', sm: 'flex-start' }}
        direction={{ base: 'column', sm: 'row' }}
        gap={4}
        mb={6}
      >
        {hideHeading ? (
          <Box />
        ) : (
          <Box>
            <H2>{title}</H2>
            {description && (
              <Text color="fg.muted" mt={1}>
                {description}
              </Text>
            )}
          </Box>
        )}
        {actions}
      </Flex>
      <Stack gap={8}>{children}</Stack>
    </>
  )
}
