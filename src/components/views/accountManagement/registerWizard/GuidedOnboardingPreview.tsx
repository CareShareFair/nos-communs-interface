'use client'

import { Box, Center } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { CommunityCardPreview } from '@/components/molecules/Cards/CommunityCard/CommunityCardPreview'
import type { BuilderCircle } from '@/components/views/networks/builder/builderCircles'
import { NetworkPreviewGraph } from '@/components/views/networks/builder/NetworkPreviewGraph'
import type { NetworkLogoFragment } from '@/graphql/api/generated'

import type { OnboardingAudience, OnboardingDraft } from './onboardingDraft'
import { PeopleSharingPreview } from './PeopleSharingPreview'

const PREVIEW_NETWORK_ID = 'onboarding-preview-network'

interface GuidedOnboardingPreviewProps {
  draft: OnboardingDraft | null
  hoveredAudience?: OnboardingAudience | null
}

/**
 * Right-pane live visual preview for the question-guided onboarding:
 * - On Step 1 (triage), renders an illustrative live graph that adapts subtly to the hovered audience.
 * - On Step 2 & 3 (network mode), renders the real-time interactive NetworkPreviewGraph.
 * - On Step 2 & 3 (community mode), renders the live CommunityCardPreview.
 */
export const GuidedOnboardingPreview = ({
  draft,
  hoveredAudience,
}: GuidedOnboardingPreviewProps) => {
  const { t } = useTranslation()

  const teaserGraph = useMemo(() => {
    if (hoveredAudience === 'association') {
      return {
        name: t('register.guidedFlow.preview.teaser.association.root'),
        circles: [
          {
            __typename: 'Circle' as const,
            id: 'teaser-a1',
            slug: 'teaser-a1',
            name: t('register.guidedFlow.preview.teaser.association.c1'),
            type: 'association',
            parentIds: [],
            childIds: [],
          },
          {
            __typename: 'Circle' as const,
            id: 'teaser-a2',
            slug: 'teaser-a2',
            name: t('register.guidedFlow.preview.teaser.association.c2'),
            type: 'association',
            parentIds: [],
            childIds: [],
          },
          {
            __typename: 'Circle' as const,
            id: 'teaser-a3',
            slug: 'teaser-a3',
            name: t('register.guidedFlow.preview.teaser.association.c3'),
            type: 'association',
            parentIds: [],
            childIds: [],
          },
          {
            __typename: 'Circle' as const,
            id: 'teaser-a4',
            slug: 'teaser-a4',
            name: t('register.guidedFlow.preview.teaser.association.s1'),
            type: 'public_service',
            parentIds: [],
            childIds: [],
          },
        ] satisfies BuilderCircle[],
      }
    }

    return {
      name: t('register.guidedFlow.preview.teaser.localAuthority.root'),
      circles: [
        {
          __typename: 'Circle' as const,
          id: 'teaser-l1',
          slug: 'teaser-l1',
          name: t('register.guidedFlow.preview.teaser.localAuthority.c1'),
          type: 'local_authority',
          parentIds: [],
          childIds: [],
        },
        {
          __typename: 'Circle' as const,
          id: 'teaser-l2',
          slug: 'teaser-l2',
          name: t('register.guidedFlow.preview.teaser.localAuthority.c2'),
          type: 'local_authority',
          parentIds: [],
          childIds: [],
        },
        {
          __typename: 'Circle' as const,
          id: 'teaser-l3',
          slug: 'teaser-l3',
          name: t('register.guidedFlow.preview.teaser.localAuthority.s1'),
          type: 'public_service',
          parentIds: [],
          childIds: [],
        },
        {
          __typename: 'Circle' as const,
          id: 'teaser-l4',
          slug: 'teaser-l4',
          name: t('register.guidedFlow.preview.teaser.localAuthority.s2'),
          type: 'public_service',
          parentIds: [],
          childIds: [],
        },
      ] satisfies BuilderCircle[],
    }
  }, [hoveredAudience, t])

  const { builderCircles, totalCount } = useMemo(() => {
    if (!draft) {
      return {
        builderCircles: teaserGraph.circles,
        totalCount: teaserGraph.circles.length,
      }
    }

    const selectedChildKeys = new Set(draft.childCollectivities.map((c) => c.key))
    const items: BuilderCircle[] = []

    for (const service of draft.mutualisedServices) {
      items.push({
        __typename: 'Circle',
        id: service.key,
        slug: service.key,
        name: service.name,
        type: 'public_service',
        parentIds: [],
        childIds: [],
      })
    }
    const customKeys = new Set(draft.customCommunities.map((c) => c.key))
    for (const custom of draft.customCommunities) {
      const parentIds =
        custom.parentKey && customKeys.has(custom.parentKey)
          ? [custom.parentKey]
          : []
      items.push({
        __typename: 'Circle',
        id: custom.key,
        slug: custom.key,
        name: custom.name,
        type: custom.type,
        parentIds,
        childIds: [],
      })
    }
    for (const child of draft.childCollectivities) {
      const parentIds =
        child.parentKey && selectedChildKeys.has(child.parentKey)
          ? [child.parentKey]
          : []
      items.push({
        __typename: 'Circle',
        id: child.key,
        slug: child.key,
        name: child.name,
        type: 'local_authority',
        customTypeLabel: child.kindLabel,
        address: child.address,
        population: child.population,
        parentIds,
        childIds: [],
      })
    }

    return { builderCircles: items, totalCount: items.length }
  }, [draft, teaserGraph.circles])

  const previewNetwork = useMemo(
    (): NetworkLogoFragment & { id: string; slug: string } => ({
      __typename: 'Network',
      id: PREVIEW_NETWORK_ID,
      slug: PREVIEW_NETWORK_ID,
      name: draft
        ? draft.name.trim() || t('networks.wizard.preview.namePlaceholder')
        : teaserGraph.name,
    }),
    [draft, t, teaserGraph.name]
  )

  if (!draft && (hoveredAudience === 'other' || hoveredAudience === 'individual')) {
    return (
      <PeopleSharingPreview
        variant={hoveredAudience === 'individual' ? 'individual' : 'group'}
      />
    )
  }

  if (draft?.mode === 'community') {
    return (
      <Center w="full" h="full">
        <CommunityCardPreview
          name={draft.name}
          type={draft.communityType ?? 'association'}
          customTypeLabel=""
          city={draft.city ?? draft.address ?? ''}
        />
      </Center>
    )
  }

  return (
    <Box w="full" h="full">
      <NetworkPreviewGraph
        network={previewNetwork}
        circles={builderCircles}
        communitiesCount={totalCount}
        height="100%"
      />
    </Box>
  )
}

