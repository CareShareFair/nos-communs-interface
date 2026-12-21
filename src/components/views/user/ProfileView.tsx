import { useQuery } from '@apollo/client/react'
import {
  Box,
  Container,
  Flex,
  Grid,
  Heading,
  Separator,
  Spacer,
  VStack,
} from '@chakra-ui/react'
import React, { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FiHome } from 'react-icons/fi'

import { client } from '@/apollo/main/client'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { PaginatedMaterialList } from '@/components/molecules/Material/PaginatedMaterialList'
import { ProfileUserCover } from '@/components/molecules/User/Profile/ProfileUserCover'
import {
  BreadcrumbCurrentLink,
  BreadcrumbLink,
  BreadcrumbRoot,
} from '@/components/ui/breadcrumb'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  MaterialPageInfo,
  ProfileView_MaterialsDocument,
  ProfileView_MaterialsQuery,
  ProfileView_UserDocument,
  SearchMaterialFragment,
} from '@/graphql/api/generated'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import { withRouter } from '../withRouter'
import { ProfilePoolingHero } from './ProfilePoolingHero'

interface ProfileViewProps {
  params?: {
    slug: string
  }
}

export const ProfileView = withRouter<ProfileViewProps>(
  ({ params: { slug } }) => {
    const [materials, setMaterials] = useState<SearchMaterialFragment[]>()
    const [afterCursor, setAfterCursor] = useState<string>()
    const [beforeCursor, setBeforeCursor] = useState<string>()
    const [pageInfo, setPageInfo] = useState<MaterialPageInfo>()

    const [totalCount, setTotalCount] = useState<number>(0)
    const [materialLoading, setLoading] = useState<boolean>(false)
    const nbToFetch = 16 // 4 x 4 cards
    const { t } = useTranslation()

    const fetchUserMaterials = useCallback(() => {
      setLoading(true)
      client
        .query<ProfileView_MaterialsQuery>({
          query: ProfileView_MaterialsDocument,
          variables: {
            owner: generatePath(UserRoutes.IRI, { slug }),
            nbToFetch,
            afterCursor,
            beforeCursor,
          },
          errorPolicy: 'ignore',
          fetchPolicy: 'no-cache',
        })
        .then((res) => {
          setLoading(false)
          if (!res.data?.ownerMaterials) {
            return
          }
          setMaterials(
            res.data?.ownerMaterials?.edges
              ?.map((edge) => edge.node!)
              .filter(Boolean) || []
          )
          setPageInfo(res.data?.ownerMaterials?.pageInfo || null)
          setTotalCount(res.data?.ownerMaterials?.totalCount)
        })
    }, [nbToFetch, afterCursor, beforeCursor, slug])

    const { data } = useQuery(ProfileView_UserDocument, {
      variables: {
        id: generatePath(UserRoutes.IRI, { slug }),
      },
    })
    useEffect(() => {
      fetchUserMaterials()
    }, [fetchUserMaterials])

    if (!data?.user) {
      return <FullScreenLoader />
    }

    return (
      <>
        <Meta title={data.user.fullname} />
        <Container>
          <BreadcrumbRoot py={2} color="brand.600">
            <BreadcrumbLink asChild>
              <Link to="/">
                <FiHome />
              </Link>
            </BreadcrumbLink>
            <BreadcrumbCurrentLink>{data.user?.fullname}</BreadcrumbCurrentLink>
          </BreadcrumbRoot>
          <ProfileUserCover user={data.user} />
        </Container>
        <Separator mt="5" />
        <Box boxShadow="md" bg={useColorModeValue('white', 'gray.800')}>
          {(materialLoading && <FullScreenLoader />) ||
            (materials && materials.length > 0 && (
              <VStack>
                <ProfilePoolingHero user={data.user} />
                <Box textAlign="center" fontSize="xl">
                  <Grid p={4}>
                    <VStack>
                      <Heading as="h1">
                        <Flex direction={'row'} alignItems="center">
                          <Spacer />
                          {t('pooling.index.title')}
                          <Spacer />
                        </Flex>
                      </Heading>
                      {
                        <PaginatedMaterialList
                          materials={materials}
                          pageInfo={pageInfo || ({} as MaterialPageInfo)}
                          totalCount={totalCount}
                          loading={materialLoading}
                          setBeforeCursor={setBeforeCursor}
                          setAfterCursor={setAfterCursor}
                          searchTerms={''}
                          enListe
                        />
                      }
                    </VStack>
                  </Grid>
                </Box>
              </VStack>
            )) || (
              <Container py={{ base: '16', md: '24' }}>
                <VStack gap="10" textAlign="center">
                  <Heading as={'h2'} size={'2xl'}>
                    {t('accountManagement.profile.pooling.noMaterial', {
                      firstname: data.user.firstname,
                    })}
                  </Heading>
                </VStack>
              </Container>
            )}
        </Box>
      </>
    )
  }
)
