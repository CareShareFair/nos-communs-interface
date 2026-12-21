import { useQuery } from '@apollo/client/react'
import {
  Container,
  Flex,
  Heading,
  Input,
  InputGroup,
  Square,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaSearch } from 'react-icons/fa'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { EmphasisText } from '@/components/atoms/Text/EmphasisText'
import { PaginatedMaterialList } from '@/components/molecules/Material/PaginatedMaterialList'
import {
  CommunityMaterialsList_CommunityHierarchyDocument,
  CommunityMaterialsListDocument,
  CommunityShowView_CommunityQuery,
  MaterialPageInfo,
  SearchMaterialFragment,
} from '@/graphql/api/generated'

export const CommunityMaterialsList = ({
  circle,
  previewOnly = false,
  canShowEmptyCreateMessage = true,
}: {
  circle: CommunityShowView_CommunityQuery['circle']
  previewOnly?: boolean
  canShowEmptyCreateMessage?: boolean
}) => {
  const [materials, setMaterials] = useState<SearchMaterialFragment[]>()
  const [afterCursor, setAfterCursor] = useState<string>()
  const [beforeCursor, setBeforeCursor] = useState<string>()
  const [pageInfo, setPageInfo] = useState<MaterialPageInfo>()
  const [totalCount, setTotalCount] = useState<number>(0)
  const [localSearchTerms, setLocalSearchTerms] = useState<string>('')
  const [debouncedSearchTerms, setDebouncedSearchTerms] = useState<string>('')
  const nbToFetch = previewOnly ? 40 : 20
  const { t } = useTranslation()
  const debounceTimer = useRef<NodeJS.Timeout | undefined>(undefined)

  useEffect(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current)
    }

    debounceTimer.current = setTimeout(() => {
      setDebouncedSearchTerms(localSearchTerms)
    }, 300)

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current)
      }
    }
  }, [localSearchTerms])

  const { data: hierarchyData } = useQuery(
    CommunityMaterialsList_CommunityHierarchyDocument,
    {
      variables: {
        slug: circle!.slug,
      },
    }
  )

  const { data, loading } = useQuery(CommunityMaterialsListDocument, {
    variables: {
      circleSlugs: [
        ...(hierarchyData?.parentsCircles?.map((_circle) => _circle.slug!) ||
          []),
        circle!.slug,
      ],
      searchTerms: debouncedSearchTerms,
      beforeCursor,
      afterCursor,
      nbToFetch,
    },
    // Nos Communs patch (10 December 2026): the API lists a community's material to its
    // members only, so a non-member gets the explanation and no (always empty) preview.
    skip: previewOnly || !circle || !hierarchyData?.parentsCircles,
    fetchPolicy: 'network-only',
  })

  useEffect(() => {
    if (data?.searchMaterials) {
      setMaterials(
        data.searchMaterials.edges?.map((edge) => edge.node!).filter(Boolean) ||
          []
      )
      setPageInfo(data.searchMaterials.pageInfo || null)
      setTotalCount(data.searchMaterials.totalCount)
    }
  }, [data])

  return (
    <Container maxW="8xl" py={8}>
      <Flex direction="column" gap={6}>
        {!previewOnly && (
          <InputGroup startElement={<FaSearch />}>
            <Input
              maxW="600px"
              aria-label={t('pooling.index.search.placeholder')}
              placeholder={t('pooling.index.search.placeholder')}
              value={localSearchTerms}
              onChange={(e) => setLocalSearchTerms(e.target.value)}
              bg="white"
              _dark={{ bg: 'gray.700' }}
              borderRadius="full"
              boxShadow="sm"
              size="lg"
            />
          </InputGroup>
        )}
        {previewOnly ? (
          <VStack gap={6} align="stretch">
            <Stack align="center" gap={3} textAlign="center">
              <Square
                size="16"
                p="4"
                borderWidth="1px"
                rounded="lg"
                color="brand.fg"
              >
                <FaSearch size={28} />
              </Square>
              <Heading as="h2" size="2xl" fontWeight="medium">
                <EmphasisText color="brand.fg">
                  {t('communities.show.materialsRestricted.title')}
                </EmphasisText>
              </Heading>
              <Text fontSize="lg" color="gray.400" maxW="3xl">
                <EmphasisText color="brand.fg">
                  {t('communities.show.materialsRestricted.description')}
                </EmphasisText>
              </Text>
            </Stack>
          </VStack>
        ) : (
          (loading && (
            <Flex justify="center" align="center" minH="200px">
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
              searchTerms={debouncedSearchTerms}
              canShowEmptyCreateMessage={canShowEmptyCreateMessage}
              enListe
              avecProprietaire
            />
          ))
        )}
      </Flex>
    </Container>
  )
}
