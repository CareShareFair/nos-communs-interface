import 'swiper/css'

import { useQuery } from '@apollo/client/react'
import { Box, Card, Flex, Heading, Stack, Text } from '@chakra-ui/react'
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FiHome } from 'react-icons/fi'
import { LuSparkles } from 'react-icons/lu'
import { toast } from 'react-toastify'
import { useDebounce } from 'react-use'

import { OwnershipMaterialForm } from '@/components/atoms/Form/Material/Ownership/OwnershipMaterialForm'
import { Meta } from '@/components/atoms/Meta/Meta'
import {
  catalogItemFromTemplateLike,
  MaterialCatalogSplitPicker,
} from '@/components/molecules/MaterialCatalogSplitPicker'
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
  GetMaterialTemplatesDocument,
  NetworkShowView_NetworkDocument,
  NetworkShowView_NetworkQuery,
  NetworkShowView_NetworkQueryVariables,
} from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'
import { useContextualPath } from '@/hooks/useContextualPath'
import { useTracking } from '@/hooks/useTracking'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import {
  generatePath,
  Link,
  useLocation,
  useNavigate,
  useParams,
} from '@/routing'
import { useAddFromTemplatesStore } from '@/stores/addFromTemplatesStore'
import { useImagePlaceholder } from '@/utils/image'
import { sortCatalogMaterialTemplates } from '@/utils/sortCatalogMaterialTemplates'

import { useCreateMaterialsFromTemplates } from './useCreateMaterialsFromTemplates'

type AddFromTemplatesFormValues = {
  mainOwnership: string | null
}

const AddMaterialsFromTemplates = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { slug } = useParams<{ slug: string }>()
  const { contextName, isNetwork, contextIri } = useContext()
  const { generateContextualPath } = useContextualPath()
  const { captureEvent } = useTracking()
  const { control, getValues, trigger } = useForm<AddFromTemplatesFormValues>({
    defaultValues: {
      mainOwnership: null,
    },
    mode: 'onSubmit',
  })
  const materialsPath = generateContextualPath('materials')
  const isCommunityPath = location.pathname.startsWith('/c/')
  const isNetworkPath = location.pathname.startsWith('/n/') || isNetwork
  const networkIri = useMemo(() => {
    if (!isNetworkPath) return null
    if (slug) {
      return generatePath(NetworksRoutes.IRI, { slug })
    }
    return contextIri
  }, [isNetworkPath, slug, contextIri])
  const contextDashboardPath = generateContextualPath('dashboard')
  const materialsBreadcrumbLabel =
    isCommunityPath || isNetworkPath
      ? t('menu.my.materials_circle')
      : t('pooling.my_materials.index.title')

  const { createMaterials, isSubmitting } = useCreateMaterialsFromTemplates()

  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('')

  const {
    availableTemplates,
    selectedTemplates,
    setAllTemplates,
    addTemplate,
    removeTemplate,
    clearSelection,
  } = useAddFromTemplatesStore()

  useDebounce(() => setDebouncedSearchTerm(searchTerm), 500, [searchTerm])

  const { data: networkContextData } = useQuery<
    NetworkShowView_NetworkQuery,
    NetworkShowView_NetworkQueryVariables
  >(NetworkShowView_NetworkDocument, {
    variables: {
      id: networkIri ?? '',
    },
    skip: !isNetworkPath || !networkIri,
  })

  const mainOwnershipOptions = useMemo(
    () =>
      networkContextData?.network?.circles?.edges
        ?.map((edge) => edge?.node)
        .filter((circle): circle is NonNullable<typeof circle> =>
          Boolean(circle)
        )
        .sort((a, b) =>
          a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' })
        )
        .map((circle) => ({
          value: circle.id,
          label: circle.name,
          logoUrl: circle.logo?.contentUrl,
        })) ?? [],
    [networkContextData]
  )

  useEffect(() => {
    const style = document.createElement('style')
    style.id = 'hide-widgets-mobile'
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
      const styleElement = document.getElementById('hide-widgets-mobile')
      if (styleElement) {
        styleElement.remove()
      }
    }
  }, [])

  const { data, loading } = useQuery(GetMaterialTemplatesDocument, {
    variables: {
      searchTerms: debouncedSearchTerm || '',
    },
    notifyOnNetworkStatusChange: false,
  })

  const allTemplates = useMemo(() => {
    const nodes =
      data?.templatesMaterials?.edges
        ?.map((edge) => edge?.node)
        .filter(
          (n): n is NonNullable<typeof n> & { name: string } =>
            Boolean(n) && typeof n?.name === 'string'
        ) ?? []
    return sortCatalogMaterialTemplates(nodes)
  }, [data])

  // Sync GraphQL results into the store when the fetched template *set* changes.
  // Do not depend on `availableTemplates`: after a selection it is a subset of `allTemplates`,
  // so comparing available IDs to the full query list would always differ and retrigger
  // setAllTemplates in an infinite loop.
  useEffect(() => {
    if (allTemplates.length === 0) {
      return
    }
    const newIds = allTemplates
      .map((tmpl: { id: string }) => tmpl.id)
      .sort()
      .join(',')
    const prevIds = useAddFromTemplatesStore
      .getState()
      .allTemplates.map((tmpl: { id: string }) => tmpl.id)
      .sort()
      .join(',')
    if (newIds !== prevIds) {
      setAllTemplates(allTemplates)
    }
  }, [allTemplates, setAllTemplates])

  const isInitialLoading = loading && availableTemplates.length === 0

  const noImage = useImagePlaceholder('square')

  const catalogItems = useMemo(
    () =>
      availableTemplates.map((node) =>
        catalogItemFromTemplateLike(node, noImage)
      ),
    [availableTemplates, noImage]
  )

  const selectedCatalogItems = useMemo(
    () =>
      selectedTemplates.map((node) =>
        catalogItemFromTemplateLike(node, noImage)
      ),
    [selectedTemplates, noImage]
  )

  const infoBgColor = useColorModeValue('blue.50', 'blue.900')
  const infoBorderColor = useColorModeValue('blue.200', 'blue.700')
  const infoTitleColor = useColorModeValue('blue.700', 'blue.200')
  const infoDescColor = useColorModeValue('blue.600', 'blue.300')

  const helpBanner = (
    <Card.Root bg={infoBgColor} borderColor={infoBorderColor}>
      <Card.Body>
        <Stack gap="2">
          <Text fontWeight="medium" color={infoTitleColor}>
            {t('pooling.addFromTemplates.info.title')}
          </Text>
          <Text fontSize="sm" color={infoDescColor}>
            {t('pooling.addFromTemplates.info.description')}
          </Text>
        </Stack>
      </Card.Body>
    </Card.Root>
  )

  const handleSubmit = async () => {
    if (selectedTemplates.length === 0) {
      toast.error(t('pooling.addFromTemplates.validation.minOneTemplate'))
      return
    }

    if (isNetworkPath) {
      const isMainOwnershipValid = await trigger('mainOwnership')
      if (!isMainOwnershipValid) {
        return
      }
    }

    const selectedTemplateIds = selectedTemplates.map((tmpl) => tmpl.id)

    captureEvent('materials_created_from_templates', {
      template_count: selectedTemplateIds.length,
      template_ids: selectedTemplateIds,
    })

    const ok = await createMaterials(selectedTemplateIds, {
      mainOwnership: isNetworkPath ? getValues('mainOwnership') : null,
    })

    if (ok) {
      clearSelection()
      navigate(`${materialsPath}?filters[includeDraft]=true`)
    }
  }

  return (
    <>
      <Meta title={t('pooling.addFromTemplates.meta.title')} />
      <Box maxW="100%" py="8" px={{ base: 4, md: 8 }} pb={{ base: 24, lg: 8 }}>
        <BreadcrumbRoot py={2} color="brand.600">
          <BreadcrumbLink asChild>
            <Link to="/">
              <FiHome />
            </Link>
          </BreadcrumbLink>
          {contextDashboardPath && contextName ? (
            <BreadcrumbLink asChild>
              <Link to={contextDashboardPath}>{contextName}</Link>
            </BreadcrumbLink>
          ) : null}
          <BreadcrumbLink asChild>
            <Link to={materialsPath}>{materialsBreadcrumbLabel}</Link>
          </BreadcrumbLink>
          <BreadcrumbCurrentLink>
            {t('pooling.addFromTemplates.title')}
          </BreadcrumbCurrentLink>
        </BreadcrumbRoot>
        <Stack gap="8">
          <Stack gap="4">
            <Flex align="center" gap="3">
              <LuSparkles size={32} />
              <Heading size="4xl">
                {t('pooling.addFromTemplates.title')}
              </Heading>
            </Flex>
            <Text fontSize="lg" color="gray.600">
              {t('pooling.addFromTemplates.description')}
            </Text>
          </Stack>

          <MaterialCatalogSplitPicker
            helpBanner={helpBanner}
            search={{
              label: t('pooling.addFromTemplates.search.label'),
              helperText: t('pooling.addFromTemplates.search.helper'),
              placeholder: t('pooling.addFromTemplates.search.placeholder'),
              value: searchTerm,
              onChange: setSearchTerm,
            }}
            catalogItems={catalogItems}
            loading={loading}
            isInitialLoading={isInitialLoading}
            debouncedSearchTerm={debouncedSearchTerm}
            selectionMode="multiple"
            selectedItems={selectedCatalogItems}
            onCatalogItemClick={(item) => addTemplate(item.id)}
            onRemoveSelected={(item) => removeTemplate(item.id)}
            onClearSelection={clearSelection}
            strings={{
              availableCount: (count: number) =>
                t('pooling.addFromTemplates.availableCount', { count }),
              selectedTitle: t('pooling.addFromTemplates.selected.title'),
              selectedEmpty: t('pooling.addFromTemplates.selected.empty'),
              emptySearchTitle: t('pooling.addFromTemplates.empty.title'),
              emptySearchDescription: t(
                'pooling.addFromTemplates.empty.description'
              ),
              allSelectedTitle: t('pooling.addFromTemplates.allSelected.title'),
              allSelectedDescription: t(
                'pooling.addFromTemplates.allSelected.description'
              ),
              clearSelection: t('pooling.addFromTemplates.clearSelection'),
            }}
            primaryAction={{
              label: t('pooling.addFromTemplates.submit', {
                count: selectedTemplates.length,
              }),
              onClick: () => void handleSubmit(),
              disabled: selectedTemplates.length === 0 || isSubmitting,
              loading: isSubmitting,
            }}
            secondaryAction={{
              label: t('global:cancel'),
              onClick: () => navigate(materialsPath),
            }}
            actionsTopContent={
              isNetworkPath ? (
                <OwnershipMaterialForm<AddFromTemplatesFormValues>
                  inputName="mainOwnership"
                  control={control}
                  options={mainOwnershipOptions}
                  rules={{
                    required: t('pooling.form.mainOwnership.networkRequired'),
                  }}
                />
              ) : undefined
            }
          />
        </Stack>
      </Box>
    </>
  )
}

export const AddMaterialsFromTemplatesPage = AddMaterialsFromTemplates

export const AddMaterialsFromTemplatesView = inUserSpace(
  (_props: WithUserProps) => <AddMaterialsFromTemplates />
)
