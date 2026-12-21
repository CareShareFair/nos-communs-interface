import { NetworkStatus } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import { Container } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FiHome } from 'react-icons/fi'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { EditMaterialForm } from '@/components/molecules/Form/Pooling/Material/EditMaterialForm'
import { MaterialFormSteps } from '@/components/molecules/Form/Pooling/Material/types'
import {
  inUserSpace,
  WithUserProps,
} from '@/components/templates/AccountManagement/inUserSpace'
import {
  BreadcrumbCurrentLink,
  BreadcrumbLink,
  BreadcrumbRoot,
} from '@/components/ui/breadcrumb'
import { EditMaterialDocument } from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'
import {
  CommunitiesRoutes,
  NetworksRoutes,
  PoolingRoutes,
} from '@/routes/_hooks/routes.enum'
import { generatePath, Link, Navigate, useLocation, useParams } from '@/routing'
import { getSlugFromContextIri } from '@/utils/contextSwitchNavigation'

const MyMaterialEdit = () => {
  const { t } = useTranslation()
  const location = useLocation()
  const { contextIri, isCircle, isNetwork } = useContext()
  const { slug, communitySlug, networkSlug, materialSlug, step } = useParams<{
    slug?: string
    communitySlug?: string
    networkSlug?: string
    materialSlug?: string
    step?: string
  }>()
  const isCommunityPath = location.pathname.startsWith('/c/')
  const isNetworkPath = location.pathname.startsWith('/n/')
  const resolvedCommunitySlug =
    communitySlug ?? (isCommunityPath ? slug : undefined)
  const resolvedNetworkSlug = networkSlug ?? (isNetworkPath ? slug : undefined)
  const resolvedMaterialSlug =
    materialSlug ?? (!isCommunityPath && !isNetworkPath ? slug : undefined)
  const slugFromContextIri = getSlugFromContextIri(contextIri)
  /** When URL is `/pooling/...` but the app is in circle/network context, still treat as contextual for nav. */
  const effectiveCommunitySlug =
    resolvedCommunitySlug ??
    (!isCommunityPath && !isNetworkPath && isCircle
      ? (slugFromContextIri ?? undefined)
      : undefined)
  const effectiveNetworkSlug =
    resolvedNetworkSlug ??
    (!isCommunityPath && !isNetworkPath && isNetwork
      ? (slugFromContextIri ?? undefined)
      : undefined)
  const id = generatePath(PoolingRoutes.IRI, { slug: resolvedMaterialSlug! })
  const isCommunityContext = Boolean(effectiveCommunitySlug)
  const isNetworkContext = Boolean(effectiveNetworkSlug)
  const getMaterialEditStepPath = (targetStep: MaterialFormSteps) => {
    if (effectiveCommunitySlug && resolvedMaterialSlug) {
      return generatePath(CommunitiesRoutes.MaterialEditStep, {
        communitySlug: effectiveCommunitySlug,
        materialSlug: resolvedMaterialSlug,
        step: targetStep,
      })
    }
    if (effectiveNetworkSlug && resolvedMaterialSlug) {
      return generatePath(NetworksRoutes.MaterialEditStep, {
        networkSlug: effectiveNetworkSlug,
        materialSlug: resolvedMaterialSlug,
        step: targetStep,
      })
    }
    return generatePath(PoolingRoutes.EditMyMaterialStep, {
      slug: resolvedMaterialSlug ?? '',
      step: targetStep,
    })
  }

  // All hooks must be called before any conditional returns
  const { data, networkStatus } = useQuery(EditMaterialDocument, {
    variables: {
      id,
    },
    skip: !resolvedMaterialSlug,
    notifyOnNetworkStatusChange: true,
  })
  const material = data?.material

  const awaitingFirstMaterial =
    !material &&
    (networkStatus === NetworkStatus.loading ||
      networkStatus === NetworkStatus.setVariables)

  // Legacy URL step "addons" merged into "options"
  if (resolvedMaterialSlug && step === 'addons') {
    return (
      <Navigate
        to={getMaterialEditStepPath(MaterialFormSteps.Options)}
        replace
      />
    )
  }

  // Redirect to first step if no step is specified
  if (!step && resolvedMaterialSlug) {
    return (
      <Navigate
        to={getMaterialEditStepPath(MaterialFormSteps.Informations)}
        replace
      />
    )
  }

  if (awaitingFirstMaterial || !material) {
    return <FullScreenLoader />
  }

  // At this point, step should always be defined due to the redirect above.
  // Validate it is a known form step before handing it to the form.
  const currentStep = Object.values(MaterialFormSteps).find(
    (formStep) => formStep === step
  )
  if (!currentStep) {
    return <FullScreenLoader />
  }

  return (
    <>
      <Meta title={t('pooling.edit.title', { material })} />
      {material && (
        <Container maxW="full" px={{ base: 4, md: 8 }}>
          <BreadcrumbRoot py={2} color="brand.600">
            <BreadcrumbLink asChild>
              <Link to="/">
                <FiHome />
              </Link>
            </BreadcrumbLink>
            <BreadcrumbLink asChild>
              <Link
                to={generatePath(PoolingRoutes.Show, { slug: material.slug! })}
              >
                {material.name}
              </Link>
            </BreadcrumbLink>
            <BreadcrumbLink asChild>
              <Link
                to={
                  effectiveCommunitySlug
                    ? generatePath(CommunitiesRoutes.Dashboard, {
                        slug: effectiveCommunitySlug,
                      })
                    : effectiveNetworkSlug
                      ? generatePath(NetworksRoutes.Dashboard, {
                          slug: effectiveNetworkSlug,
                        })
                      : PoolingRoutes.MyMaterials
                }
              >
                {effectiveCommunitySlug || effectiveNetworkSlug
                  ? material.mainOwnership?.ownerLabel
                  : t('pooling.my_materials.index.title')}
              </Link>
            </BreadcrumbLink>
            <BreadcrumbCurrentLink>
              {t('pooling.edit.breadcrumb', { material })}
            </BreadcrumbCurrentLink>
          </BreadcrumbRoot>
          <EditMaterialForm step={currentStep} material={material} />
        </Container>
      )}
    </>
  )
}

export const MyMaterialEditPage = MyMaterialEdit

export const MyMaterialEditView = inUserSpace((_props: WithUserProps) => (
  <MyMaterialEdit />
))
