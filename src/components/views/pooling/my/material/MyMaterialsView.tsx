import 'swiper/css'

import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useMutation, useQuery } from '@apollo/client/react'
import {
  Box,
  Button,
  ButtonGroup,
  Card,
  Container,
  Flex,
  Heading,
  HStack,
  SimpleGrid,
  useBreakpointValue,
} from '@chakra-ui/react'
import { parseAsStringLiteral, useQueryState } from 'nuqs'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaChevronDown } from 'react-icons/fa'
import { FiHome } from 'react-icons/fi'
import {
  LuFilter,
  LuPause,
  LuPlay,
  LuPlus,
  LuSparkles,
  LuUpload,
} from 'react-icons/lu'
import { toast } from 'react-toastify'
import { useDebounce } from 'react-use'
import { Swiper, SwiperSlide } from 'swiper/react'

import { FilterCountBadge } from '@/components/atoms/Badge'
import { RainbowButton } from '@/components/atoms/Button'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { TabNavigationLayout } from '@/components/layout/TabNavigationLayout'
import { BulkActionBar } from '@/components/molecules/ActionBar/BulkActionBar'
import { SelectableMaterialCard } from '@/components/molecules/Cards/MaterialCard/SelectableMaterialCard'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { MaterialTable } from '@/components/molecules/Table/Material/MaterialTable'
import {
  inUserSpace,
  WithUserProps,
} from '@/components/templates/AccountManagement/inUserSpace'
import {
  BreadcrumbCurrentLink,
  BreadcrumbLink,
  BreadcrumbRoot,
} from '@/components/ui/breadcrumb'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/menu'
import { Pagination } from '@/components/ui/pagination'
import { AddFromTemplatesCTA } from '@/components/views/pooling/my/material/AddFromTemplatesCTA'
import { MyMaterialsEmptyState } from '@/components/views/pooling/my/material/MyMaterialsEmptyState'
import { MyMaterialsFiltersDrawer } from '@/components/views/pooling/my/material/MyMaterialsFiltersDrawer'
import { useMaterialsListScope } from '@/components/views/pooling/my/material/useMaterialsListScope'
import {
  MyMaterialsTabs,
  useMyMaterialsTabs,
} from '@/components/views/pooling/my/material/useMyMaterialsTabs'
import { MaterialContextualButton } from '@/components/views/pooling/show/MaterialContextualButton'
import {
  CoOwnedMaterialsDocument,
  CoOwnedMaterialsQuery,
  CoOwnedMaterialsQueryVariables,
  DeleteMaterialDocument,
  MaterialContextualButtonFragment,
  MyMaterialsDocument,
  MyMaterialsQuery,
  MyMaterialsQueryVariables,
  NetworkShowView_NetworkDocument,
  NetworkShowView_NetworkQuery,
  NetworkShowView_NetworkQueryVariables,
  PauseMaterialDocument,
  PublishMaterialDocument,
} from '@/graphql/api/generated'
import { useBulkActions } from '@/hooks/useBulkActions'
import { useContext } from '@/hooks/useContext'
import { useContextualPath } from '@/hooks/useContextualPath'
import { usePagination } from '@/hooks/usePagination'
import { useTracking } from '@/hooks/useTracking'
import { ViewMode } from '@/hooks/useViewMode'
import { modeAffiche } from '@/nosCommuns/liste/affichage'
import { BasculeAffichage } from '@/nosCommuns/liste/BasculeAffichage'
import {
  BoutonSelectionner,
  useModeSelection,
} from '@/nosCommuns/liste/BoutonSelectionner'
import { ListeLignes } from '@/nosCommuns/liste/LigneListe'
import { LigneObjet } from '@/nosCommuns/liste/LigneObjet'
import { ObjetsNonPartagesBandeau } from '@/nosCommuns/partage'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'
import {
  MyMaterialsViewMode,
  useMyMaterialsFilters,
  useMyMaterialsPagination,
  useMyMaterialsStore,
  useMyMaterialsUI,
} from '@/stores/myMaterialsStore'
import { normalizeMaterialStatus } from '@/utils/materialUserActions'

import { MaterialImportModal } from './import/MaterialImportModal'
import {
  countActiveMyMaterialsTextFilters,
  createMyMaterialsTextFilters,
} from './myMaterialsTextFilters'

const MyMaterials = () => {
  const { t } = useTranslation()
  const { captureEvent } = useTracking()
  const [includeDraftParam, setIncludeDraftParam] = useQueryState(
    'filters[includeDraft]'
  )
  const { isCircle, isNetwork, contextIri, contextName } = useContext()
  const { generateContextualPath } = useContextualPath()
  const [isFiltersOpen, setIsFiltersOpen] = useState(false)
  const {
    isCommunityPath,
    isNetworkPath,
    routeCircleSlug,
    materialsScopeIsNetwork,
    materialsScopeIsCircle,
    networkIriForMaterials,
    pathContextScopeMismatch,
  } = useMaterialsListScope()

  const contextualDashboardPath = generateContextualPath('dashboard')
  const addFromTemplatesPath = generateContextualPath('addFromTemplates')

  // Zustand store hooks
  const ui = useMyMaterialsUI()
  const filters = useMyMaterialsFilters()

  const pagination = usePagination({ pageSize: ui.pageSize })
  const tabs = useMyMaterialsTabs()
  const isMobile = useBreakpointValue({ base: true, lg: false })
  const surTelephone = useBreakpointValue({ base: true, md: false })
  const mode = modeAffiche(ui.viewMode, surTelephone)
  const ctaPosition = useBreakpointValue({ base: 0, md: 2, xl: 3 }) ?? 3

  // `tab` query param via nuqs. The default (MY_PERSONAL_MATERIALS) is omitted
  // from the URL; CO_OWNED writes `?tab=…`. nuqs owns the URL round-trip.
  const [tabParam, setActiveTab] = useQueryState(
    'tab',
    parseAsStringLiteral([
      MyMaterialsTabs.MY_PERSONAL_MATERIALS,
      MyMaterialsTabs.CO_OWNED_MATERIALS,
    ]).withDefault(MyMaterialsTabs.MY_PERSONAL_MATERIALS)
  )
  // Network scope only exposes personal materials. Derive the effective tab so
  // the first render is already correct (no flash where both queries are
  // skipped), and strip any stale `?tab=CO_OWNED` from the URL via the effect.
  const activeTab = materialsScopeIsNetwork
    ? MyMaterialsTabs.MY_PERSONAL_MATERIALS
    : tabParam

  useEffect(() => {
    if (
      materialsScopeIsNetwork &&
      tabParam !== MyMaterialsTabs.MY_PERSONAL_MATERIALS
    ) {
      void setActiveTab(MyMaterialsTabs.MY_PERSONAL_MATERIALS)
    }
  }, [materialsScopeIsNetwork, tabParam, setActiveTab])

  const swiperConfig = useMemo(
    () => ({
      spaceBetween: 16,
      slidesPerView: 1.2,
      breakpoints: {
        640: {
          slidesPerView: 2,
          spaceBetween: 16,
        },
      },
      touchStartPreventDefault: false,
      touchMoveStopPropagation: true,
      watchOverflow: true,
      resistance: true,
      resistanceRatio: 0.85,
    }),
    []
  )

  // Check for filters[includeDraft] URL parameter on mount
  useEffect(() => {
    if (includeDraftParam === 'true') {
      if (!filters.showPausedMaterials) {
        filters.setShowPausedMaterials(true)
      }
      // Refetch to show newly added materials
      refetch()
      // Remove the parameter from URL after applying it
      void setIncludeDraftParam(null)
    }
  }, [])

  // Hide Chatwoot and Sentry widgets on mobile
  useEffect(() => {
    const style = document.createElement('style')
    style.id = 'hide-widgets-mobile-my-materials'
    // Should we always hide on mobile ? Maybe, but for now, only here.
    style.textContent = `
      @media (max-width: 1024px) {
        #sentry-feedback,
        .woot-widget-bubble,
        .woot--bubble-holder {
          display: none !important;
        }
      }
    `
    document.head.appendChild(style)

    return () => {
      const styleElement = document.getElementById(
        'hide-widgets-mobile-my-materials'
      )
      if (styleElement) {
        styleElement.remove()
      }
    }
  }, [])

  const [debouncedTextFilters, setDebouncedTextFilters] = useState({
    ...createMyMaterialsTextFilters(filters.filters),
  })

  useDebounce(
    () => {
      setDebouncedTextFilters(createMyMaterialsTextFilters(filters.filters))
    },
    350,
    [
      filters.filters?.searchTerms,
      filters.filters?.name,
      filters.filters?.brand,
      filters.filters?.model,
      filters.filters?.reference,
    ]
  )

  const { data: networkContextData, loading: networkContextLoading } = useQuery<
    NetworkShowView_NetworkQuery,
    NetworkShowView_NetworkQueryVariables
  >(NetworkShowView_NetworkDocument, {
    variables: {
      id: networkIriForMaterials,
    },
    skip: !materialsScopeIsNetwork || !networkIriForMaterials,
  })

  const networkCircleOptions = useMemo(
    () =>
      networkContextData?.network?.circles?.edges
        ?.map((edge) => edge?.node)
        .filter((circle): circle is NonNullable<typeof circle> =>
          Boolean(circle)
        )
        .map((circle) => ({
          value: circle.slug,
          label: circle.name,
        })) ?? [],
    [networkContextData]
  )

  /**
   * While the network circles query is loading, we must not run myMaterials with circleSlugs: [] —
   * that disagrees with X-Communo-Context-Iri during URL/context mismatch (see MyBookingsViewBase
   * which passes optional circleSlugs from filters, not an empty derived list).
   */
  const pendingNetworkCirclesForMaterials =
    materialsScopeIsNetwork &&
    Boolean(networkIriForMaterials) &&
    networkContextLoading

  /**
   * Context switches before the URL updates (e.g. still on /n/... while header is already a circle).
   * Skip materials queries until pathname and context agree — avoids transient Apollo errors
   * especially network → community.
   */
  const pendingRouteContextAlignment = pathContextScopeMismatch

  const activeCircleSlug = useMemo(() => {
    if (isCommunityPath && routeCircleSlug) {
      return routeCircleSlug
    }
    if (!isCircle || !contextIri) return undefined
    const match = contextIri.match(/\/circles\/([^/]+)/)
    return match?.[1]
  }, [isCommunityPath, routeCircleSlug, isCircle, contextIri])

  const effectiveCircleSlugs = useMemo(() => {
    if (materialsScopeIsNetwork) {
      const selected = filters.filters?.selectedNetworkCircleSlugs ?? []
      if (selected.length > 0) {
        return selected
      }
      if (networkContextLoading) {
        return undefined
      }
      const fromNetwork = networkCircleOptions.map((option) => option.value)
      return fromNetwork.length > 0 ? fromNetwork : undefined
    }

    if (materialsScopeIsCircle && activeCircleSlug) {
      return [activeCircleSlug]
    }

    return undefined
  }, [
    materialsScopeIsNetwork,
    materialsScopeIsCircle,
    activeCircleSlug,
    filters.filters?.selectedNetworkCircleSlugs,
    networkCircleOptions,
    networkContextLoading,
  ])

  const myMaterialsQueryVariables = useMemo(
    () => ({
      ...pagination.variables,
      nbToFetch: ui.pageSize,
      statusesList: filters.filters?.statusesList,
      categoryIds: filters.filters?.selectedCategoryIds ?? [],
      searchTerms: debouncedTextFilters.searchTerms,
      name: debouncedTextFilters.name,
      brand: debouncedTextFilters.brand,
      model: debouncedTextFilters.model,
      reference: debouncedTextFilters.reference,
      circleSlugs: effectiveCircleSlugs,
    }),
    [
      pagination.variables,
      ui.pageSize,
      filters.filters?.statusesList,
      filters.filters?.selectedCategoryIds,
      debouncedTextFilters.searchTerms,
      debouncedTextFilters.name,
      debouncedTextFilters.brand,
      debouncedTextFilters.model,
      debouncedTextFilters.reference,
      effectiveCircleSlugs,
    ]
  )

  // Query for personal materials
  const {
    loading: loadingPersonal,
    error: errorPersonal,
    data: dataPersonal,
    refetch: refetchPersonal,
  } = useQuery<MyMaterialsQuery, MyMaterialsQueryVariables>(
    MyMaterialsDocument,
    {
      // Nos Communs : toujours relire la liste au serveur (un objet tout juste publié
      // manquait tant que la page n'était pas rechargée).
      fetchPolicy: 'cache-and-network',
      variables: myMaterialsQueryVariables,
      skip:
        activeTab !== MyMaterialsTabs.MY_PERSONAL_MATERIALS ||
        pendingNetworkCirclesForMaterials ||
        pendingRouteContextAlignment,
    }
  )

  // Query for co-owned materials
  const {
    loading: loadingCoOwned,
    error: errorCoOwned,
    data: dataCoOwned,
    refetch: refetchCoOwned,
  } = useQuery<CoOwnedMaterialsQuery, CoOwnedMaterialsQueryVariables>(
    CoOwnedMaterialsDocument,
    {
      // Nos Communs : toujours relire la liste au serveur (un objet tout juste publié
      // manquait tant que la page n'était pas rechargée).
      fetchPolicy: 'cache-and-network',
      variables: myMaterialsQueryVariables,
      skip:
        materialsScopeIsNetwork ||
        activeTab !== MyMaterialsTabs.CO_OWNED_MATERIALS ||
        pendingRouteContextAlignment,
    }
  )

  // Use the appropriate query based on active tab
  const loading =
    activeTab === MyMaterialsTabs.MY_PERSONAL_MATERIALS
      ? loadingPersonal
      : loadingCoOwned
  const listAreaLoading =
    loading ||
    pendingRouteContextAlignment ||
    (activeTab === MyMaterialsTabs.MY_PERSONAL_MATERIALS &&
      pendingNetworkCirclesForMaterials)
  const error =
    activeTab === MyMaterialsTabs.MY_PERSONAL_MATERIALS
      ? errorPersonal
      : errorCoOwned
  const data =
    activeTab === MyMaterialsTabs.MY_PERSONAL_MATERIALS
      ? dataPersonal
      : dataCoOwned
  const refetch =
    activeTab === MyMaterialsTabs.MY_PERSONAL_MATERIALS
      ? refetchPersonal
      : refetchCoOwned

  const refetchPersonalRef = useRef(refetchPersonal)
  const refetchCoOwnedRef = useRef(refetchCoOwned)
  refetchPersonalRef.current = refetchPersonal
  refetchCoOwnedRef.current = refetchCoOwned

  const skipContextRefetchOnMountRef = useRef(true)
  const lastContextIriRefetchedRef = useRef<string | null | undefined>(
    undefined
  )
  useEffect(() => {
    if (skipContextRefetchOnMountRef.current) {
      skipContextRefetchOnMountRef.current = false
      lastContextIriRefetchedRef.current = contextIri
      return
    }
    if (lastContextIriRefetchedRef.current === contextIri) {
      return
    }
    lastContextIriRefetchedRef.current = contextIri
    void refetchPersonalRef.current()
    if (!materialsScopeIsNetwork) {
      void refetchCoOwnedRef.current()
    }
  }, [contextIri, materialsScopeIsNetwork])

  const handlePageSizeChange = (newPageSize: number) => {
    ui.handlePageSizeChange(newPageSize)
    pagination.resetPagination()
  }

  const pageInfo =
    activeTab === MyMaterialsTabs.MY_PERSONAL_MATERIALS
      ? dataPersonal?.myMaterials?.pageInfo
      : dataCoOwned?.coOwnedMaterials?.pageInfo
  const totalCount =
    activeTab === MyMaterialsTabs.MY_PERSONAL_MATERIALS
      ? dataPersonal?.myMaterials?.totalCount || 0
      : dataCoOwned?.coOwnedMaterials?.totalCount || 0
  const materials =
    activeTab === MyMaterialsTabs.MY_PERSONAL_MATERIALS
      ? dataPersonal?.myMaterials?.edges
          ?.map((edge) => edge.node)
          .filter((item) => item !== undefined) || []
      : dataCoOwned?.coOwnedMaterials?.edges
          ?.map((edge) => edge.node)
          .filter((item) => item !== undefined) || []
  const cardBgColor = useColorModeValue('white', 'gray.800')
  const hasData = materials.length > 0

  const [deleteMaterial] = useMutation(DeleteMaterialDocument)
  const [pauseMaterialMut] = useMutation(PauseMaterialDocument)
  const [publishMaterialMut] = useMutation(PublishMaterialDocument)
  const [statusBatchOp, setStatusBatchOp] = useState<
    null | 'pause' | 'publish'
  >(null)

  const createDeleteMutation = (id: string) => () => {
    const materialToDelete = materials.find((material) => material.id === id)

    return deleteMaterial({
      variables: { id },
      refetchQueries: [
        {
          query: MyMaterialsDocument,
          variables: {
            ...pagination.variables,
            nbToFetch: ui.pageSize,
            statusesList: filters.filters?.statusesList ?? [
              'draft',
              'paused',
              'published',
            ],
            categoryIds: filters.filters?.selectedCategoryIds ?? [],
            ...createMyMaterialsTextFilters(filters.filters),
            circleSlugs: effectiveCircleSlugs,
          },
        },
        {
          query: CoOwnedMaterialsDocument,
          variables: {
            ...pagination.variables,
            nbToFetch: ui.pageSize,
            statusesList: filters.filters?.statusesList ?? [
              'draft',
              'paused',
              'published',
            ],
            categoryIds: filters.filters?.selectedCategoryIds ?? [],
            ...createMyMaterialsTextFilters(filters.filters),
            circleSlugs: effectiveCircleSlugs,
          },
        },
      ],
    }).then((res) => {
      if (CombinedGraphQLErrors.is(res.error)) {
        throw new Error(t('pooling.my_materials.index.dialog.delete.error'))
      }

      if (materialToDelete) {
        captureEvent('material_deleted', {
          material_id: materialToDelete.id,
          material_name: materialToDelete.name,
          material_slug: materialToDelete.slug,
          material_brand: materialToDelete.brand,
          material_model: materialToDelete.model,
          material_status: materialToDelete.status,
          deletion_mode: 'bulk',
        })
      }

      return res
    })
  }

  const bulkActions = useBulkActions({
    items: materials || [],
    createDeleteMutation,
    onSuccess: (deletedCount) => {
      captureEvent('materials_bulk_deleted', {
        deleted_count: deletedCount,
        deletion_mode: 'bulk',
        total_materials_before: materials.length,
      })

      toast.success(
        t('pooling.my_materials.index.dialog.delete.success', {
          count: deletedCount,
        })
      )
      refetch()
    },
    onError: () => {
      toast.error(t('toasts:pooling.my_materials.index.dialog.delete.error'))
    },
  })

  const batchSelectionByStatus = useMemo(() => {
    const selected = (materials || []).filter((m) =>
      bulkActions.selectedItemIds.includes(m.id)
    )
    const publishedIds: string[] = []
    const unpublishedIds: string[] = []
    for (const m of selected) {
      const s = normalizeMaterialStatus(m.status)
      if (s === 'published') {
        publishedIds.push(m.id)
      } else {
        unpublishedIds.push(m.id)
      }
    }
    return { publishedIds, unpublishedIds }
  }, [materials, bulkActions.selectedItemIds])

  const showBatchUnpublish = batchSelectionByStatus.publishedIds.length > 0
  const showBatchPublish = batchSelectionByStatus.unpublishedIds.length > 0

  const handleBatchPause = useCallback(async () => {
    const ids = batchSelectionByStatus.publishedIds
    if (ids.length === 0) return

    setStatusBatchOp('pause')
    try {
      const results = await Promise.allSettled(
        ids.map((id) =>
          pauseMaterialMut({ variables: { id } }).then((res) => {
            if (CombinedGraphQLErrors.is(res.error)) {
              throw new Error('gql')
            }
            return res
          })
        )
      )
      const ok = results.filter((r) => r.status === 'fulfilled').length
      const failed = results.length - ok

      if (failed === 0) {
        captureEvent('materials_batch_paused', {
          count: ok,
          selection_size: bulkActions.selectedItemIds.length,
        })
        toast.success(
          t('pooling.my_materials.index.batch.pauseSuccess', { count: ok })
        )
        bulkActions.clearSelection()
      } else {
        toast.error(t('pooling.my_materials.index.batch.error'))
        if (ok > 0) {
          bulkActions.clearSelection()
        }
      }
    } finally {
      setStatusBatchOp(null)
      void refetch()
    }
  }, [
    batchSelectionByStatus,
    bulkActions.clearSelection,
    bulkActions.selectedItemIds,
    captureEvent,
    pauseMaterialMut,
    refetch,
    t,
  ])

  const handleBatchPublish = useCallback(async () => {
    const ids = batchSelectionByStatus.unpublishedIds
    if (ids.length === 0) return

    setStatusBatchOp('publish')
    try {
      const results = await Promise.allSettled(
        ids.map((id) =>
          publishMaterialMut({ variables: { id } }).then((res) => {
            if (CombinedGraphQLErrors.is(res.error)) {
              throw new Error('gql')
            }
            return res
          })
        )
      )
      const ok = results.filter((r) => r.status === 'fulfilled').length
      const failed = results.length - ok

      if (failed === 0) {
        captureEvent('materials_batch_published', {
          count: ok,
          selection_size: bulkActions.selectedItemIds.length,
        })
        toast.success(
          t('pooling.my_materials.index.batch.publishSuccess', { count: ok })
        )
        bulkActions.clearSelection()
      } else {
        toast.error(t('pooling.my_materials.index.batch.error'))
        if (ok > 0) {
          bulkActions.clearSelection()
        }
      }
    } finally {
      setStatusBatchOp(null)
      void refetch()
    }
  }, [
    batchSelectionByStatus,
    bulkActions.clearSelection,
    bulkActions.selectedItemIds,
    captureEvent,
    publishMaterialMut,
    refetch,
    t,
  ])

  const activeFiltersCount = useMemo(() => {
    let count = 0
    // Nos Communs (lot B) : tout afficher est le défaut ; « publiés seulement » est le filtre.
    if (!filters.showPausedMaterials) count++
    if ((filters.filters?.selectedNetworkCircleSlugs?.length ?? 0) > 0) count++
    if ((filters.filters?.selectedCategoryIds?.length ?? 0) > 0) count++
    count += countActiveMyMaterialsTextFilters(
      createMyMaterialsTextFilters(filters.filters)
    )
    return count
  }, [
    filters.showPausedMaterials,
    filters.filters?.selectedNetworkCircleSlugs,
    filters.filters?.selectedCategoryIds,
    filters.filters?.searchTerms,
    filters.filters?.name,
    filters.filters?.brand,
    filters.filters?.model,
    filters.filters?.reference,
  ])

  const resetFiltersDrawer = useCallback(() => {
    // Nos Communs (lot B) : réinitialiser revient au défaut, tous les objets affichés.
    filters.setShowPausedMaterials(true)
    filters.updateFilters({
      searchTerms: '',
      name: '',
      brand: '',
      model: '',
      reference: '',
      selectedCategoryIds: [],
      selectedNetworkCircleSlugs: [],
    })
  }, [filters])

  const selection = useModeSelection(bulkActions.clearSelection, mode)

  const actions = useMemo(
    () => [
      ...(mode === ViewMode.List && !materialsScopeIsNetwork
        ? [
            {
              key: 'selectionner',
              component: (
                <BoutonSelectionner
                  actif={selection.actif}
                  onClick={selection.basculer}
                />
              ),
            },
          ]
        : []),
      {
        key: 'filters',
        component: (
          <Button
            variant="outline"
            onClick={() => setIsFiltersOpen(true)}
            position="relative"
          >
            <LuFilter />
            {t('global:filters')}
            <FilterCountBadge count={activeFiltersCount} />
          </Button>
        ),
      },
      {
        key: 'toggleViewMode',
        component: (
          <BasculeAffichage viewMode={ui.viewMode} onClick={ui.setViewMode} />
        ),
      },
      {
        key: 'addMaterialButton',
        component: (
          <ButtonGroup
            size={'xs'}
            attached
            display={{ base: 'none', lg: 'flex' }}
          >
            <RainbowButton asChild>
              <Link to={PoolingRoutes.New}>
                <>
                  <LuPlus />
                  {t('pooling.my_materials.index.actions.new.label')}
                </>
              </Link>
            </RainbowButton>
            <MenuRoot positioning={{ placement: 'bottom-end' }}>
              <MenuTrigger asChild>
                <RainbowButton roundedLeft="none">
                  <FaChevronDown />
                </RainbowButton>
              </MenuTrigger>
              <MenuContent>
                <MenuItem value="add-from-templates" asChild>
                  <Link to={addFromTemplatesPath}>
                    <Flex gap={2} alignItems="center">
                      <LuSparkles />
                      {t(
                        'pooling.my_materials.index.actions.addFromTemplates.label'
                      )}
                    </Flex>
                  </Link>
                </MenuItem>
                <MenuItem
                  value="import-material"
                  onClick={() => ui.setIsImportModalOpen(true)}
                >
                  <Flex gap={2} alignItems="center">
                    <LuUpload />
                    {t('pooling.my_materials.index.actions.import.label')}
                  </Flex>
                </MenuItem>
              </MenuContent>
            </MenuRoot>
          </ButtonGroup>
        ),
      },
    ],
    [
      activeFiltersCount,
      ui,
      t,
      addFromTemplatesPath,
      mode,
      materialsScopeIsNetwork,
      selection,
    ]
  )

  const context = materialsScopeIsCircle
    ? 'circle'
    : materialsScopeIsNetwork
      ? 'network'
      : undefined

  return (
    <>
      <Meta title={t('pooling.my_materials.meta.title', { context })} />

      <Container>
        {(isCommunityPath || isNetworkPath) && contextName ? (
          <BreadcrumbRoot py={2} color="brand.600">
            <BreadcrumbLink asChild>
              <Link to="/">
                <FiHome />
              </Link>
            </BreadcrumbLink>
            {contextName ? (
              <BreadcrumbLink asChild>
                <Link to={contextualDashboardPath}>{contextName}</Link>
              </BreadcrumbLink>
            ) : null}
            <BreadcrumbCurrentLink>
              {t(
                materialsScopeIsNetwork
                  ? 'menu.my.materials_network'
                  : materialsScopeIsCircle
                    ? 'menu.my.materials_circle'
                    : 'menu.my.materials'
              )}
            </BreadcrumbCurrentLink>
          </BreadcrumbRoot>
        ) : null}
        <Heading size="3xl" py="6">
          {t(
            materialsScopeIsNetwork
              ? 'menu.my.materials_network'
              : materialsScopeIsCircle
                ? 'menu.my.materials_circle'
                : 'pooling.my_materials.index.title'
          )}
        </Heading>

        {/* Nos Communs (lot A) : objets publiés que personne ne voit */}
        <ObjetsNonPartagesBandeau />

        <Card.Root mb="20" rounded="2xl" bgColor={cardBgColor}>
          <Card.Body gap={10}>
            <TabNavigationLayout
              {...{
                tabs,
                activeTab,
                actions,
                onTabChange: (tabKey: string) => {
                  void setActiveTab(tabKey as MyMaterialsTabs)
                  pagination.resetPagination()
                },
              }}
            >
              {error ? (
                <div>{t('global:error')}</div>
              ) : listAreaLoading && !hasData ? (
                <FullScreenLoader />
              ) : hasData ? (
                mode === ViewMode.List ? (
                  // Nos Communs (17 décembre 2026) : une ligne par objet.
                  <Box
                    opacity={listAreaLoading ? 0.6 : 1}
                    transition="opacity 0.2s"
                  >
                    <ListeLignes>
                      {materials.map((material: any) => (
                        <li key={material.id}>
                          <LigneObjet
                            objet={material}
                            avecProprietaire={
                              activeTab === MyMaterialsTabs.CO_OWNED_MATERIALS
                            }
                            selection={
                              selection.actif
                                ? {
                                    cochee:
                                      bulkActions.selectedItemIds.includes(
                                        material.id
                                      ),
                                    onChange: () =>
                                      bulkActions.toggleItemSelection(
                                        material.id
                                      ),
                                    libelle: material.name ?? '',
                                  }
                                : undefined
                            }
                            actions={
                              <MaterialContextualButton
                                material={
                                  material as MaterialContextualButtonFragment
                                }
                                showEditSeeInMenu
                                onDeleteSuccess={refetch}
                                subtleTriggerBackground
                              />
                            }
                          />
                        </li>
                      ))}
                    </ListeLignes>
                  </Box>
                ) : mode === ViewMode.Table ? (
                  <Flex gap="6" direction={{ base: 'column', lg: 'row' }}>
                    {/* Table - 2/3 on desktop */}
                    <Flex flex={{ base: '1', lg: '2' }} minW="0">
                      <MaterialTable
                        materials={materials}
                        emptyState={<MyMaterialsEmptyState />}
                        refetch={refetch}
                        bulkActions={bulkActions}
                      />
                    </Flex>
                    {/* CTA - 1/3 on desktop, hidden on mobile */}
                    <Flex
                      flex={{ base: '0', lg: '1' }}
                      display={{ base: 'none', lg: 'block' }}
                      maxW={{ lg: '350px' }}
                    >
                      <AddFromTemplatesCTA />
                    </Flex>
                  </Flex>
                ) : isMobile ? (
                  <Box>
                    <Swiper {...swiperConfig}>
                      {materials.map((material: any) => (
                        <SwiperSlide key={material.id}>
                          <SelectableMaterialCard
                            id={material.id}
                            disabled={false}
                            isSelected={bulkActions.selectedItemIds.includes(
                              material.id
                            )}
                            isSelectionMode={bulkActions.isSelectionMode}
                            onSelectionChange={bulkActions.toggleItemSelection}
                            material={material}
                            refetchMaterials={refetch}
                          />
                        </SwiperSlide>
                      ))}
                    </Swiper>
                  </Box>
                ) : (
                  <SimpleGrid
                    columns={{
                      base: 1,
                      sm: 2,
                      md: 3,
                      xl: 4,
                    }}
                    gap={10}
                    opacity={listAreaLoading ? 0.6 : 1}
                    transition="opacity 0.2s"
                  >
                    {materials.slice(0, ctaPosition).map((material: any) => (
                      <SelectableMaterialCard
                        key={material.id}
                        id={material.id}
                        disabled={false}
                        isSelected={bulkActions.selectedItemIds.includes(
                          material.id
                        )}
                        isSelectionMode={bulkActions.isSelectionMode}
                        onSelectionChange={bulkActions.toggleItemSelection}
                        material={material}
                        refetchMaterials={refetch}
                      />
                    ))}
                    {/* CTA Card - hidden on mobile, shown on desktop */}
                    {/* On md (3 cols): position 3, on xl (4 cols): position 4 */}
                    <Flex display={{ base: 'none', md: 'block' }}>
                      <AddFromTemplatesCTA />
                    </Flex>
                    {materials.slice(ctaPosition).map((material: any) => (
                      <SelectableMaterialCard
                        key={material.id}
                        id={material.id}
                        disabled={false}
                        isSelected={bulkActions.selectedItemIds.includes(
                          material.id
                        )}
                        isSelectionMode={bulkActions.isSelectionMode}
                        onSelectionChange={bulkActions.toggleItemSelection}
                        material={material}
                        refetchMaterials={refetch}
                      />
                    ))}
                  </SimpleGrid>
                )
              ) : (
                <MyMaterialsEmptyState />
              )}

              <Pagination
                pageInfo={pageInfo}
                totalCount={totalCount}
                pageSize={ui.pageSize}
                onNextPage={pagination.goToNextPage}
                onPreviousPage={pagination.goToPreviousPage}
                onPageSizeChange={handlePageSizeChange}
                pageSizeOptions={[8, 16, 32, 64]}
              />
            </TabNavigationLayout>
          </Card.Body>
        </Card.Root>
      </Container>

      {!materialsScopeIsNetwork && (
        <>
          <BulkActionBar
            selectedCount={bulkActions.selectedItemIds.length}
            onDelete={bulkActions.openDeleteDialog}
            isDeleting={bulkActions.isActive}
            onClearSelection={bulkActions.clearSelection}
            extraActions={
              showBatchUnpublish || showBatchPublish ? (
                <HStack gap="2" flexShrink={0}>
                  {showBatchUnpublish ? (
                    <Button
                      variant="outline"
                      size="sm"
                      loading={statusBatchOp === 'pause'}
                      disabled={
                        bulkActions.isActive || statusBatchOp === 'publish'
                      }
                      onClick={() => void handleBatchPause()}
                    >
                      <LuPause />
                      {t('pooling.my_materials.index.batch.unpublish')}
                    </Button>
                  ) : null}
                  {showBatchPublish ? (
                    <Button
                      variant="outline"
                      size="sm"
                      loading={statusBatchOp === 'publish'}
                      disabled={
                        bulkActions.isActive || statusBatchOp === 'pause'
                      }
                      onClick={() => void handleBatchPublish()}
                    >
                      <LuPlay />
                      {t('pooling.my_materials.index.batch.publish')}
                    </Button>
                  ) : null}
                </HStack>
              ) : null
            }
          />

          <ConfirmDialog
            title={t('global:delete')}
            description={t(
              'pooling.my_materials.index.dialog.delete.description',
              {
                count: bulkActions.selectedItemIds.length,
              }
            )}
            progressText={'global:progress'}
            onConfirm={bulkActions.handleBatchDelete}
            open={bulkActions.isDeleteDialogOpen}
            setOpen={(v) =>
              v
                ? bulkActions.openDeleteDialog()
                : bulkActions.closeDeleteDialog()
            }
            isActive={bulkActions.isActive}
            progress={bulkActions.progress}
          />
        </>
      )}

      <MaterialImportModal
        isOpen={ui.isImportModalOpen}
        onClose={() => ui.setIsImportModalOpen(false)}
        onImportSuccess={() => refetch()}
      />

      <MyMaterialsFiltersDrawer
        isOpen={isFiltersOpen}
        onClose={() => setIsFiltersOpen(false)}
        onToggle={() => setIsFiltersOpen((prev) => !prev)}
        isNetwork={materialsScopeIsNetwork}
        showPausedMaterials={filters.showPausedMaterials}
        filters={filters.filters}
        networkCircleOptions={networkCircleOptions}
        onShowPausedChange={(value) => filters.setShowPausedMaterials(value)}
        onFiltersChange={(next) => filters.updateFilters(next)}
        onReset={resetFiltersDrawer}
      />

      {/* Floating action button on mobile.
          Nos Communs : masqué, il faisait doublon avec le « + » de la barre du bas
          et recouvrait les cartes. */}
      {hasData && (
        <Flex
          display="none"
          position="fixed"
          bottom="calc(84px + env(safe-area-inset-bottom))"
          right="4"
          zIndex="9999"
        >
          <MenuRoot positioning={{ placement: 'top-end' }}>
            <MenuTrigger asChild>
              <RainbowButton size="lg" rounded="full" shadow="lg">
                <LuPlus size={24} />
              </RainbowButton>
            </MenuTrigger>
            <MenuContent>
              <MenuItem value="new-material" asChild>
                <Link to={PoolingRoutes.New}>
                  <Flex gap={2} alignItems="center">
                    <LuPlus />
                    {t('pooling.my_materials.index.actions.new.label')}
                  </Flex>
                </Link>
              </MenuItem>
              <MenuItem value="add-from-templates" asChild>
                <Link to={addFromTemplatesPath}>
                  <Flex gap={2} alignItems="center">
                    <LuSparkles />
                    {t(
                      'pooling.my_materials.index.actions.addFromTemplates.label'
                    )}
                  </Flex>
                </Link>
              </MenuItem>
              <MenuItem
                value="import-material"
                onClick={() => ui.setIsImportModalOpen(true)}
              >
                <Flex gap={2} alignItems="center">
                  <LuUpload />
                  {t('pooling.my_materials.index.actions.import.label')}
                </Flex>
              </MenuItem>
            </MenuContent>
          </MenuRoot>
        </Flex>
      )}
    </>
  )
}

export const MyMaterialsPage = MyMaterials

export const MyMaterialsView = inUserSpace((_props: WithUserProps) => (
  <MyMaterials />
))
