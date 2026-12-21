import { useApolloClient, useMutation } from '@apollo/client/react'
import { useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useProfileActivation } from '@/auth/useProfileActivation'
import { getRandomNetworkColor } from '@/components/molecules/Form/Networks/networkColorPalette'
import { COMMUNITY_CREATED_PARAM } from '@/components/views/circles/CommunityCreatedNextSteps'
import { OrganizationKind } from '@/domain/network/organizationKind'
import {
  AuthUserDocument,
  NetworkNewWizard_CreateNetworkDocument,
  NewCommunityDocument,
  UpdateNetworkOrganizationKindDocument,
} from '@/graphql/api/generated'
import { useSwitchContext } from '@/hooks/useSwitchContext'
import { useTracking } from '@/hooks/useTracking'
import { CommunitiesRoutes, NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate } from '@/routing'
import { bookingSuccessConfettiPreset } from '@/utils/confetti/bookingSuccessConfettiPreset'
import { fireViewportConfettiNearToastStack } from '@/utils/confetti/viewportConfetti'

import { clearOnboardingDraft, type OnboardingDraft } from './onboardingDraft'
import { clearRegistrationIntent } from './registrationIntent'

type CreatedNetwork = { id: string; slug: string; name: string }

const BATCH_SIZE = 5

/**
 * Persists a pre-built onboarding draft (network + child collectivities + mutualised services
 * + custom communities, OR standalone community) right after the user creates an account or signs in.
 */
export const useProvisionOnboardingDraft = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const apolloClient = useApolloClient()
  const { switchContext } = useSwitchContext()
  const { markSkipped } = useProfileActivation()
  const { captureEvent, captureException } = useTracking()

  const [provisioning, setProvisioning] = useState(false)
  const [statusLabel, setStatusLabel] = useState<string | null>(null)

  // Idempotency refs so a retry never duplicates already-created entities.
  const createdNetworkRef = useRef<CreatedNetwork | null>(null)
  const organizationKindSavedRef = useRef(false)
  const createdKeysRef = useRef(new Set<string>())
  const createdCircleIdByKeyRef = useRef(new Map<string, string>())

  const [createNetwork] = useMutation(NetworkNewWizard_CreateNetworkDocument)
  const [updateOrganizationKind] = useMutation(
    UpdateNetworkOrganizationKindDocument
  )
  const [createCommunity] = useMutation(NewCommunityDocument)

  const provision = useCallback(
    async (draft: OnboardingDraft): Promise<boolean> => {
      const trimmedName = draft.name.trim()
      if (!trimmedName) return false

      setProvisioning(true)
      try {
        if (draft.mode === 'community') {
          setStatusLabel(t('register.guidedFlow.provisioning.creatingCommunity'))
          const res = await createCommunity({
            variables: {
              input: {
                name: trimmedName,
                type: draft.communityType ?? 'association',
                address: draft.address || draft.city || undefined,
                latitude: draft.latitude || undefined,
                longitude: draft.longitude || undefined,
                explicitLocationLabel: draft.address || draft.city || undefined,
                indexable: true,
              } as any,
            },
          })

          const created = res.data?.createCircle?.circle
          if (!created?.slug) {
            throw new Error('missing created community')
          }

          clearOnboardingDraft()
          clearRegistrationIntent()
          markSkipped()
          void apolloClient.refetchQueries({ include: [AuthUserDocument] })
          fireViewportConfettiNearToastStack(bookingSuccessConfettiPreset)
          toast.success(t('toasts:communities.new.success'))
          captureEvent('onboarding_draft_provisioned', {
            mode: 'community',
            audience: draft.audience,
          })

          const path = generatePath(CommunitiesRoutes.Show, {
            slug: created.slug,
          })
          navigate(`${path}?${COMMUNITY_CREATED_PARAM}=1`)
          return true
        }

        // Network mode
        setStatusLabel(t('register.guidedFlow.provisioning.creatingNetwork'))
        const network: CreatedNetwork =
          createdNetworkRef.current ??
          (await createNetwork({
            variables: {
              input: {
                name: trimmedName,
                address: draft.address || undefined,
                latitude: draft.latitude || undefined,
                longitude: draft.longitude || undefined,
                explicitLocationLabel: draft.address || undefined,
                shareMaterialsWithAllNetworkCommunitiesByDefault: true,
                primaryColor: getRandomNetworkColor(),
              },
            },
          }).then((res) => {
            const created = res.data?.createNetwork?.network
            if (!created?.id || !created.slug) {
              throw new Error('missing created network')
            }
            return { id: created.id, slug: created.slug, name: created.name }
          }))
        createdNetworkRef.current = network

        if (draft.organizationKind && !organizationKindSavedRef.current) {
          const isLocalAuthority =
            draft.organizationKind === OrganizationKind.LocalAuthority
          await updateOrganizationKind({
            variables: {
              input: {
                id: network.id,
                organizationKind: draft.organizationKind,
                ...(isLocalAuthority && draft.siret
                  ? { siret: draft.siret }
                  : {}),
              },
            },
          })
          organizationKindSavedRef.current = true
        }

        const pendingChildren = draft.childCollectivities.filter(
          (item) => !createdKeysRef.current.has(item.key)
        )
        const pendingServices = draft.mutualisedServices.filter(
          (item) => !createdKeysRef.current.has(item.key)
        )
        const pendingCustom = draft.customCommunities.filter(
          (item) => !createdKeysRef.current.has(item.key)
        )

        const totalSubItems =
          pendingChildren.length +
          pendingServices.length +
          pendingCustom.length
        if (totalSubItems > 0) {
          setStatusLabel(
            t('register.guidedFlow.provisioning.creatingCommunities', {
              count: totalSubItems,
            })
          )
        }

        // Create collectivities level by level (1 -> 2 -> 3) so parent IRIs exist for linking.
        const maxDepth = pendingChildren.reduce(
          (acc, c) => Math.max(acc, c.depth ?? 1),
          1
        )
        for (let level = 1; level <= maxDepth; level += 1) {
          const levelItems = pendingChildren.filter(
            (c) => (c.depth ?? 1) === level
          )
          for (let i = 0; i < levelItems.length; i += BATCH_SIZE) {
            const batch = levelItems.slice(i, i + BATCH_SIZE)
            await Promise.all(
              batch.map(async (child) => {
                const isLocalWithTerritory = Boolean(
                  child.siren || child.population != null
                )
                const parentIri = child.parentKey
                  ? createdCircleIdByKeyRef.current.get(child.parentKey)
                  : undefined
                const res = await createCommunity({
                  variables: {
                    input: {
                      name: child.name,
                      type: isLocalWithTerritory ? 'local_authority' : 'other',
                      ...(!isLocalWithTerritory && {
                        customTypeLabel: child.kindLabel,
                      }),
                      ...(child.siren && { siren: child.siren }),
                      ...(!child.siren &&
                        child.population != null && {
                          declaredTerritoryName: child.name,
                          declaredPopulation: child.population,
                        }),
                      address: child.address || undefined,
                      latitude: child.latitude || undefined,
                      longitude: child.longitude || undefined,
                      explicitLocationLabel: child.address || undefined,
                      indexable: true,
                      networks: [network.id],
                      ...(parentIri ? { parents: [parentIri] } : {}),
                    } as any,
                  },
                })
                const createdId = res.data?.createCircle?.circle?.id
                if (createdId) {
                  createdCircleIdByKeyRef.current.set(child.key, createdId)
                }
                createdKeysRef.current.add(child.key)
              })
            )
          }
        }

        for (let i = 0; i < pendingServices.length; i += BATCH_SIZE) {
          const batch = pendingServices.slice(i, i + BATCH_SIZE)
          await Promise.all(
            batch.map(async (service) => {
              await createCommunity({
                variables: {
                  input: {
                    name: service.name,
                    type: 'public_service',
                    address: draft.address || undefined,
                    latitude: draft.latitude || undefined,
                    longitude: draft.longitude || undefined,
                    explicitLocationLabel: draft.address || undefined,
                    // Nos Communs (chantier 4) : `indexable: false` veut désormais dire « invisible aux non-membres ».
                    indexable: true,
                    networks: [network.id],
                  } as any,
                },
              })
              createdKeysRef.current.add(service.key)
            })
          )
        }

        // Create custom communities in topological order (parents before children) so parent IRIs exist.
        const remainingCustom = [...pendingCustom]
        let guard = remainingCustom.length + 1
        while (remainingCustom.length > 0 && guard > 0) {
          guard -= 1
          const remainingKeys = new Set(remainingCustom.map((c) => c.key))
          const readyBatch = remainingCustom.filter(
            (c) => !c.parentKey || !remainingKeys.has(c.parentKey)
          )
          const batchSource =
            readyBatch.length > 0 ? readyBatch : [remainingCustom[0]]
          const batchKeys = new Set(batchSource.map((c) => c.key))
          for (let i = 0; i < batchSource.length; i += BATCH_SIZE) {
            const slice = batchSource.slice(i, i + BATCH_SIZE)
            await Promise.all(
              slice.map(async (community) => {
                const parentIri = community.parentKey
                  ? createdCircleIdByKeyRef.current.get(community.parentKey)
                  : undefined
                const res = await createCommunity({
                  variables: {
                    input: {
                      name: community.name,
                      type: community.type,
                      address: draft.address || undefined,
                      latitude: draft.latitude || undefined,
                      longitude: draft.longitude || undefined,
                      explicitLocationLabel: draft.address || undefined,
                      // Nos Communs (chantier 4) : `indexable: false` veut désormais dire « invisible aux non-membres ».
                      indexable: true,
                      networks: [network.id],
                      ...(parentIri ? { parents: [parentIri] } : {}),
                    } as any,
                  },
                })
                const createdId = res.data?.createCircle?.circle?.id
                if (createdId) {
                  createdCircleIdByKeyRef.current.set(community.key, createdId)
                }
                createdKeysRef.current.add(community.key)
              })
            )
          }
          for (let i = remainingCustom.length - 1; i >= 0; i -= 1) {
            if (batchKeys.has(remainingCustom[i].key)) {
              remainingCustom.splice(i, 1)
            }
          }
        }

        setStatusLabel(t('register.guidedFlow.provisioning.openingWorkspace'))
        await switchContext(network.id, network.name)

        clearOnboardingDraft()
        clearRegistrationIntent()
        markSkipped()
        fireViewportConfettiNearToastStack(bookingSuccessConfettiPreset)
        toast.success(t('toasts:networks.wizard.success'))
        captureEvent('onboarding_draft_provisioned', {
          mode: 'network',
          audience: draft.audience,
          children_count: draft.childCollectivities.length,
          services_count: draft.mutualisedServices.length,
          custom_count: draft.customCommunities.length,
        })

        const params = new URLSearchParams({ created: '1' })
        if (draft.planIntent === 'signature') {
          params.set('plan', 'signature')
        }
        navigate(
          `${generatePath(NetworksRoutes.Dashboard, { slug: network.slug })}?${params.toString()}`
        )
        return true
      } catch (error) {
        console.error('[useProvisionOnboardingDraft] provisioning failed', error)
        captureException(
          error instanceof Error ? error : new Error(String(error))
        )
        toast.error(t('toasts:networks.wizard.error'))
        return false
      } finally {
        setProvisioning(false)
        setStatusLabel(null)
      }
    },
    [
      apolloClient,
      captureEvent,
      captureException,
      createCommunity,
      createNetwork,
      markSkipped,
      navigate,
      switchContext,
      t,
      updateOrganizationKind,
    ]
  )

  return { provision, provisioning, statusLabel }
}

