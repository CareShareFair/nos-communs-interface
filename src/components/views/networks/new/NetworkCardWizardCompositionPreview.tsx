'use client'

import { useQuery } from '@apollo/client/react'
import { Box } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import type { BuilderCircle } from '@/components/views/networks/builder/builderCircles'
import { NetworkPreviewGraph } from '@/components/views/networks/builder/NetworkPreviewGraph'
import {
  type NetworkLogoFragment,
  NetworkNewWizard_MyCirclesDocument,
} from '@/graphql/api/generated'

import type { NetworkWizardFormValues } from './networkWizardTypes'

const PREVIEW_NETWORK_ID = 'preview-network'

/**
 * Step 2 wizard preview: live interactive network graph (from feat/network-builder)
 * updating in real time as communes, mutualised services, managed or external communities
 * are toggled on the left.
 */
export const NetworkCardWizardCompositionPreview = () => {
  const { t } = useTranslation()
  const { control } = useFormContext<NetworkWizardFormValues>()
  const name = useWatch({ control, name: 'name' }) ?? ''
  const managedCircleIris =
    useWatch({ control, name: 'managedCircleIris' }) ?? []
  const externalCircles = useWatch({ control, name: 'externalCircles' }) ?? []
  const pendingChildren =
    useWatch({ control, name: 'pendingChildCollectivities' }) ?? []
  const pendingServices =
    useWatch({ control, name: 'pendingMutualisedServices' }) ?? []

  const { data: myCirclesData } = useQuery(NetworkNewWizard_MyCirclesDocument, {
    variables: { disabled: false, searchTerms: undefined },
  })
  const myCircles = useMemo(
    () =>
      myCirclesData?.myCircles?.edges
        ?.map((e) => e?.node)
        .filter((n): n is NonNullable<typeof n> => Boolean(n)) ?? [],
    [myCirclesData?.myCircles?.edges]
  )

  const builderCircles = useMemo<BuilderCircle[]>(() => {
    const byId = new Map<string, BuilderCircle>()

    const managedSet = new Set(managedCircleIris)
    for (const c of myCircles) {
      if (managedSet.has(c.id)) {
        byId.set(c.id, {
          __typename: 'Circle',
          id: c.id,
          slug: c.slug,
          name: c.name,
          logo: c.logo ?? undefined,
          parentIds: [],
          childIds: [],
        })
      }
    }

    for (const c of externalCircles) {
      if (!byId.has(c.id)) {
        byId.set(c.id, {
          __typename: 'Circle',
          id: c.id,
          slug: c.slug,
          name: c.name,
          logo: c.logoContentUrl
            ? { __typename: 'CircleLogo', id: c.id, contentUrl: c.logoContentUrl }
            : undefined,
          parentIds: [],
          childIds: [],
        })
      }
    }

    const pendingChildKeys = new Set(pendingChildren.map((c) => c.key))
    for (const c of pendingChildren) {
      if (!byId.has(c.key)) {
        const parentIds =
          c.parentKey && pendingChildKeys.has(c.parentKey) ? [c.parentKey] : []
        byId.set(c.key, {
          __typename: 'Circle',
          id: c.key,
          slug: c.key,
          name: c.name,
          type: 'local_authority',
          customTypeLabel: c.kindLabel,
          address: c.address,
          population: c.population,
          parentIds,
          childIds: [],
        })
      }
    }

    for (const s of pendingServices) {
      if (!byId.has(s.key)) {
        byId.set(s.key, {
          __typename: 'Circle',
          id: s.key,
          slug: s.key,
          name: s.name,
          type: 'public_service',
          parentIds: [],
          childIds: [],
        })
      }
    }

    return [...byId.values()].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    )
  }, [
    externalCircles,
    managedCircleIris,
    myCircles,
    pendingChildren,
    pendingServices,
  ])

  const displayName =
    name.trim() || t('networks.wizard.preview.namePlaceholder')

  const previewNetwork = useMemo(
    (): NetworkLogoFragment & { id: string; slug: string } => ({
      __typename: 'Network',
      id: PREVIEW_NETWORK_ID,
      slug: PREVIEW_NETWORK_ID,
      name: displayName,
    }),
    [displayName]
  )

  return (
    <Box w="full" h="full">
      <NetworkPreviewGraph
        network={previewNetwork}
        circles={builderCircles}
        communitiesCount={builderCircles.length}
        height="100%"
      />
    </Box>
  )
}
