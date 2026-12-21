import { useQuery } from '@apollo/client/react'
import { useMemo } from 'react'

import { useAuth } from '@/auth/useAuth'
import {
  administeredCircles,
  forWhoContextIri,
  resolveForWho,
} from '@/components/views/pooling/Search/v2/context/forWho'
import { memberCircleSlugs } from '@/components/views/pooling/Search/v2/searchArgs'
import { parseFacetsJson } from '@/components/views/pooling/Search/v2/searchFacets'
import { FOR_ME } from '@/components/views/pooling/Search/v2/searchParams'
import { useRefetchOnChange } from '@/components/views/pooling/Search/v2/searchRequest'
import { useApolloRequestContext } from '@/contexts/GraphqlContextIriOverrideContext'
import {
  SearchHomeCategoryImagesDocument,
  SearchHomeMyCommunitiesDocument,
  SearchMaterialFacetsV2Document,
} from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'

import {
  categoryImagesBySlug,
  homeCommunities,
  popularRootCategories,
} from './searchHome'

/**
 * Data of the connected home, the empty search: for whom it searches (the same default as
 * `/pooling`: the global context when it is a circle I administer, myself otherwise), how many
 * materials that gives, the popular categories and my communities with their counters.
 *
 * The counters are `no-cache`, like the search: the context header is not part of Apollo's
 * cache key. Nothing is asked of the search API without an active membership.
 */
export const useSearchHome = () => {
  const { user } = useAuth()
  const { contextIri } = useContext()

  const isMember = useMemo(() => memberCircleSlugs(user).size > 0, [user])
  const administered = useMemo(() => administeredCircles(user), [user])
  const { value: forWho } = resolveForWho(null, administered, contextIri)
  const requestContextIri = forWhoContextIri(forWho, user?.id)
  const requestContext = useApolloRequestContext(requestContextIri)

  const facetsQuery = useQuery(SearchMaterialFacetsV2Document, {
    variables: { searchTerms: '' },
    context: requestContext,
    fetchPolicy: 'no-cache',
    errorPolicy: 'all',
    skip: !isMember,
  })
  useRefetchOnChange(requestContextIri, facetsQuery.refetch)

  const imagesQuery = useQuery(SearchHomeCategoryImagesDocument, {
    skip: !isMember,
  })
  const communitiesQuery = useQuery(SearchHomeMyCommunitiesDocument, {
    skip: !isMember,
  })

  const payload = facetsQuery.data?.materialSearchFacets
  const facets = useMemo(
    () => parseFacetsJson(payload?.facetsJson),
    [payload?.facetsJson]
  )

  const categories = useMemo(
    () =>
      popularRootCategories(
        facets?.categories,
        categoryImagesBySlug(imagesQuery.data)
      ),
    [facets, imagesQuery.data]
  )

  const communities = useMemo(() => {
    const memberships = (
      communitiesQuery.data?.currentUser?.circleMemberships?.edges ?? []
    )
      .map((edge) => edge?.node)
      .filter((node): node is NonNullable<typeof node> => !!node?.circle)

    return homeCommunities(memberships, facets?.circles ?? null)
  }, [communitiesQuery.data, facets])

  return {
    firstname: user?.firstname ?? '',
    isMember,
    /** `FOR_ME` or the slug of the circle searched for. */
    forWho,
    /** Context header of the home's searches. */
    requestContextIri,
    /** Name of the circle searched for, null when searching for myself. */
    forName:
      forWho === FOR_ME
        ? null
        : (administered.find((circle) => circle.slug === forWho)?.name ??
          forWho),
    /** Materials of the empty search; null while unknown or degraded. */
    total: payload && !payload.degraded ? (payload.total ?? null) : null,
    facetsLoading: facetsQuery.loading,
    categories,
    communities,
    communitiesLoading: communitiesQuery.loading,
  }
}

export type SearchHomeData = ReturnType<typeof useSearchHome>
