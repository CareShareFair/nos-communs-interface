import { Box, Flex, Grid, Heading, Spacer, VStack } from '@chakra-ui/react'
import { parseAsString, useQueryState } from 'nuqs'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { client } from '@/apollo/main/client'
import { useAuth } from '@/auth/useAuth'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { PaginatedMaterialList } from '@/components/molecules/Material/PaginatedMaterialList'
import {
  MaterialPageInfo,
  SearchAlertFragment,
  SearchMaterialFragment,
  SearchMaterialsDocument,
  SearchMaterialsQuery,
} from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'
import { useTracking } from '@/hooks/useTracking'

import { NoCommunitySearchView } from './edge/NoCommunitySearchView'
import { UnauthenticatedSearchView } from './edge/UnauthenticatedSearchView'

export const SearchView = () => {
  const { t } = useTranslation()
  const auth = useAuth()
  const [materials, setMaterials] = useState<SearchMaterialFragment[]>()
  const [alert, setAlert] = useState<SearchAlertFragment>()
  const [afterCursor, setAfterCursor] = useState<string>()
  const [beforeCursor, setBeforeCursor] = useState<string>()
  const [pageInfo, setPageInfo] = useState<MaterialPageInfo>()
  const [totalCount, setTotalCount] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(false)
  const nbToFetch = 24 // 5 lines of 4 cards
  const { captureEvent } = useTracking()
  const { contextIri } = useContext()

  const prevSearchTermsRef = useRef<string>('')
  const prevContextIriRef = useRef<string | null>(null)
  const lastFetchedVariablesRef = useRef<string>('')

  const meta = (
    <Meta
      title={t('pooling.index.meta.title')}
      description={t('pooling.index.meta.description')}
    />
  )

  const [searchTerms] = useQueryState('q', parseAsString.withDefault(''))

  const fetchMaterials = useCallback(() => {
    if (!auth.user) {
      return
    }

    const searchTermsChanged = prevSearchTermsRef.current !== searchTerms
    const contextIriChanged = prevContextIriRef.current !== contextIri

    let currentBefore = beforeCursor
    let currentAfter = afterCursor

    if (searchTermsChanged || contextIriChanged) {
      prevSearchTermsRef.current = searchTerms
      prevContextIriRef.current = contextIri

      setBeforeCursor(undefined)
      setAfterCursor(undefined)

      currentBefore = undefined
      currentAfter = undefined
    }

    const variablesJson = JSON.stringify({
      searchTerms,
      beforeCursor: currentBefore,
      afterCursor: currentAfter,
      contextIri,
    })

    if (lastFetchedVariablesRef.current === variablesJson) {
      return
    }
    lastFetchedVariablesRef.current = variablesJson

    if (searchTerms) {
      captureEvent('search_performed', {
        search_terms: searchTerms,
        search_type: 'materials',
        user_authenticated: true,
      })
    }

    setLoading(true)
    client
      .query<SearchMaterialsQuery>({
        query: SearchMaterialsDocument,
        variables: {
          searchTerms,
          beforeCursor: currentBefore,
          afterCursor: currentAfter,
          nbToFetch,
        },
        errorPolicy: 'ignore',
        fetchPolicy: 'no-cache',
      })
      .then((res) => {
        setLoading(false)
        setAlert(res.data?.materialSearchAlerts?.edges?.[0]?.node)
        if (!res.data?.searchMaterials) {
          return
        }

        const results =
          res.data?.searchMaterials?.edges
            ?.map((edge) => edge.node!)
            .filter(Boolean) || []

        captureEvent('search_results_loaded', {
          search_terms: searchTerms,
          results_count: results.length,
          total_count: res.data?.searchMaterials?.totalCount,
          has_alert: !!res.data?.materialSearchAlerts?.edges?.[0]?.node,
        })

        setMaterials(results)
        setPageInfo(res.data?.searchMaterials?.pageInfo || null)
        setTotalCount(res.data?.searchMaterials?.totalCount)
      })
      .catch((error) => {
        captureEvent('search_error', {
          search_terms: searchTerms,
          error_message: error.message,
        })
      })
  }, [
    auth.user,
    searchTerms,
    contextIri,
    beforeCursor,
    afterCursor,
    nbToFetch,
    captureEvent,
  ])

  useEffect(() => {
    fetchMaterials()
  }, [searchTerms, contextIri, fetchMaterials])

  if (auth.loading) {
    return (
      <>
        {meta}
        <FullScreenLoader />
      </>
    )
  }

  if (!auth.user) {
    return (
      <>
        {meta}
        <UnauthenticatedSearchView />
      </>
    )
  }

  if (
    auth.user?.circleMemberships?.edges?.filter(
      (edge) => edge?.node?.status === 'ok'
    ).length === 0 &&
    !auth.loading
  ) {
    return (
      <>
        {meta}
        <NoCommunitySearchView />
      </>
    )
  }

  return (
    <>
      {meta}

      <Box textAlign="center" fontSize="xl" mt={{ base: 3, sm: 10 }}>
        <Grid p={4}>
          {/* Nos Communs : tache de couleur floue retirée (interface plus calme, et le
              flou de 70 px coûte cher aux téléphones modestes) */}
          <VStack>
            <Heading as="h1">
              <Flex direction={'row'} alignItems="center">
                <Spacer />
                {t('pooling.index.title')}
              </Flex>
            </Heading>

            {(loading && (
              <Flex width="100%" justify="center" align="center" py={8}>
                <FullScreenLoader />
              </Flex>
            )) ||
              (materials && (
                <PaginatedMaterialList
                  materials={materials}
                  pageInfo={pageInfo || ({} as MaterialPageInfo)}
                  totalCount={totalCount}
                  loading={loading}
                  setBeforeCursor={setBeforeCursor}
                  setAfterCursor={setAfterCursor}
                  alert={alert}
                  searchTerms={searchTerms}
                />
              ))}
          </VStack>
        </Grid>
      </Box>
    </>
  )
}
