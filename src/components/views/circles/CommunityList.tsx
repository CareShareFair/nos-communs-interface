import { Box, HStack, TagLabel, TagRoot } from '@chakra-ui/react'
import React from 'react'

import { InsuranceCertificateBadge } from '@/components/atoms/InsuranceCertificateBadge/InsuranceCertificateBadge'
import { Tooltip } from '@/components/ui/tooltip'
import { CommunityShowView_CommunityFragment } from '@/graphql/api/generated'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

export const CommunityList = ({
  communities,
}: {
  communities: CommunityShowView_CommunityFragment[]
}) => {
  return (
    <Box mt={2} spaceX={1}>
      {communities.map((node) => {
        if (!node) return null
        return (
          <Tooltip
            content={node.explicitLocationLabel}
            key={`communityChildren${node.id}`}
          >
            <Link
              to={generatePath(CommunitiesRoutes.Show, {
                slug: node.slug,
              })}
            >
              <TagRoot size={'md'} rounded="full" colorPalette="gray">
                <TagLabel>
                  <HStack gap={1} alignItems="center">
                    <span>{node.name}</span>
                    <InsuranceCertificateBadge
                      insuranceCertificate={
                        (node as any).insuranceCertificateDocument
                      }
                      size="1em"
                    />
                  </HStack>
                </TagLabel>
              </TagRoot>
            </Link>
          </Tooltip>
        )
      })}
    </Box>
  )
}
