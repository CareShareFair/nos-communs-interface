import { useQuery } from '@apollo/client/react'
import {
  Badge,
  Button,
  Card,
  Container,
  HStack,
  Image,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuArrowLeft,
  LuCalendar,
  LuEyeOff,
  LuGlobe,
  LuLink,
  LuMapPin,
  LuPencil,
  LuUsers,
} from 'react-icons/lu'

import { useAssistantPageContext } from '@/components/admin/assistant/assistantPageContext'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { AdminPageHeader } from '@/components/molecules/Admin/Header'
import { Avatar } from '@/components/ui/avatar'
import { FormSection } from '@/components/ui/form-section'
import {
  AdminCommunitiesDetailDocument,
  CirclePermissionType,
} from '@/graphql/api/generated'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link, useParams } from '@/routing'
import { dateFnsLocaleByAppLocale, formatOptionalDate } from '@/utils/date'

import { AdminCommunityTerritorySection } from '../territory/AdminCommunityTerritorySection'

export const AdminCommunitiesDetailView = () => {
  const { t, i18n } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const locale = dateFnsLocaleByAppLocale(i18n.language)

  // Load circle via circles query
  const { data, loading, error } = useQuery(AdminCommunitiesDetailDocument, {
    variables: {
      slug,
      first: 1,
    },
    skip: !slug,
  })

  const circle = data?.circles?.edges?.find((edge) => {
    return edge.node?.slug === slug
  })?.node
  useAssistantPageContext({
    kind: 'community',
    id: circle?._Id,
    label: circle?.name,
  })

  if (loading) {
    return <FullScreenLoader />
  }

  if (error || !circle) {
    return (
      <Container maxW="full" py="8">
        <Text>{t('global:error')}</Text>
      </Container>
    )
  }

  const adminMembers =
    circle.memberships?.edges?.flatMap((edge) =>
      edge.node &&
      (edge.node.permission === CirclePermissionType.Administrator ||
        edge.node.permission === CirclePermissionType.Owner)
        ? [edge.node]
        : []
    ) ?? []

  return (
    <>
      <Meta title={`${circle.name} - ${t('admin:communities.detail.title')}`} />

      <AdminPageHeader
        title={circle.name}
        subtitle={circle.description || 'Aucune description'}
        badge={{
          text: circle.indexable
            ? t('admin:communities.table.public')
            : t('admin:communities.table.private'),
          colorPalette: circle.indexable ? 'green' : 'gray',
        }}
        actions={
          <>
            <Link to={AdminRoutes.Communities}>
              <LuArrowLeft />
              {t('admin:actions.back')}
            </Link>
            <Link
              to={generatePath(AdminRoutes.CommunityEdit, {
                slug: circle.slug,
              })}
            >
              <LuPencil />
              {t('admin:actions.edit')}
            </Link>
          </>
        }
      />

      <Container maxW="full" py="8">
        <Stack gap="6">
          <SimpleGrid columns={{ base: 1, lg: 3 }} gap="6">
            {/* Profile Card */}
            <Card.Root>
              <Card.Body textAlign="center">
                <Stack gap="4" align="center">
                  {circle.logo?.contentUrl ? (
                    <Image
                      src={circle.logo.contentUrl}
                      alt={circle.name}
                      boxSize="20"
                      rounded="xl"
                      objectFit="cover"
                    />
                  ) : (
                    <Avatar size="2xl" name={circle.name} />
                  )}
                  <Text textStyle="xl" fontWeight="bold">
                    {circle.name}
                  </Text>
                  <Badge colorScheme={circle.indexable ? 'green' : 'gray'}>
                    {circle.indexable ? (
                      <>
                        <LuGlobe />
                        {t('admin:communities.table.public')}
                      </>
                    ) : (
                      <>
                        <LuEyeOff />
                        {t('admin:communities.table.private')}
                      </>
                    )}
                  </Badge>

                  {/* Stats rapides */}
                  <Stack gap="2" w="full">
                    <HStack justify="center" gap="4">
                      <HStack gap="1">
                        <LuUsers />
                        <Text fontSize="sm">
                          {circle.memberships?.totalCount || 0} membres
                        </Text>
                      </HStack>
                    </HStack>
                    {circle.parents &&
                      circle.parents.edges &&
                      circle.parents.edges.length > 0 && (
                        <Text fontSize="sm" color="purple.500">
                          Parent: {circle.parents.edges[0]?.node?.name}
                        </Text>
                      )}
                  </Stack>
                </Stack>
              </Card.Body>
            </Card.Root>

            {/* Details */}
            <Card.Root gridColumn={{ lg: 'span 2' }}>
              <Card.Body>
                <Stack gap="8">
                  <FormSection
                    title={t('admin:communities.detail.basicInfo')}
                    description={t('admin:communities.detail.basicInfoDesc')}
                  >
                    <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
                      <Stack>
                        <Text
                          fontSize="sm"
                          fontWeight="medium"
                          color="fg.muted"
                        >
                          {t('admin:communities.table.name')}
                        </Text>
                        <Text>{circle.name}</Text>
                      </Stack>
                      <Stack>
                        <Text
                          fontSize="sm"
                          fontWeight="medium"
                          color="fg.muted"
                        >
                          Slug
                        </Text>
                        <Text fontFamily="mono" fontSize="sm">
                          {circle.slug}
                        </Text>
                      </Stack>
                      <Stack gridColumn={{ md: 'span 2' }}>
                        <Text
                          fontSize="sm"
                          fontWeight="medium"
                          color="fg.muted"
                        >
                          Description
                        </Text>
                        <Text>
                          {circle.description || 'Aucune description'}
                        </Text>
                      </Stack>
                      {circle.website && (
                        <Stack>
                          <Text
                            fontSize="sm"
                            fontWeight="medium"
                            color="fg.muted"
                          >
                            <LuLink /> Site web
                          </Text>
                          <Text color="blue.500" fontSize="sm">
                            {circle.website}
                          </Text>
                        </Stack>
                      )}
                    </SimpleGrid>
                  </FormSection>

                  <FormSection
                    title={t('admin:communities.detail.locationInfo')}
                    description={t('admin:communities.detail.locationInfoDesc')}
                  >
                    <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
                      {circle.explicitLocationLabel && (
                        <Stack>
                          <Text
                            fontSize="sm"
                            fontWeight="medium"
                            color="fg.muted"
                          >
                            <LuMapPin /> Localisation
                          </Text>
                          <Text>{circle.explicitLocationLabel}</Text>
                        </Stack>
                      )}
                      {circle.address && (
                        <Stack>
                          <Text
                            fontSize="sm"
                            fontWeight="medium"
                            color="fg.muted"
                          >
                            Adresse
                          </Text>
                          <Text>{circle.address}</Text>
                        </Stack>
                      )}
                      {circle.city && (
                        <Stack>
                          <Text
                            fontSize="sm"
                            fontWeight="medium"
                            color="fg.muted"
                          >
                            Ville
                          </Text>
                          <Text>
                            {circle.postalCode} {circle.city}
                          </Text>
                        </Stack>
                      )}
                      {circle.country && (
                        <Stack>
                          <Text
                            fontSize="sm"
                            fontWeight="medium"
                            color="fg.muted"
                          >
                            Pays
                          </Text>
                          <Text>{circle.country}</Text>
                        </Stack>
                      )}
                    </SimpleGrid>
                  </FormSection>

                  <AdminCommunityTerritorySection circleId={circle.id} />

                  <FormSection
                    title={t('admin:communities.detail.managementInfo')}
                    description={t(
                      'admin:communities.detail.managementInfoDesc'
                    )}
                  >
                    <SimpleGrid columns={{ base: 1, md: 2 }} gap="6">
                      <Stack>
                        <Text
                          fontSize="sm"
                          fontWeight="medium"
                          color="fg.muted"
                        >
                          Administrateurs
                        </Text>
                        {adminMembers.length > 0 ? (
                          <Stack gap="2">
                            {adminMembers.map((member) => (
                              <HStack key={member.id} gap="3">
                                <Avatar
                                  size="sm"
                                  src={
                                    member.user.avatar?.contentUrl || undefined
                                  }
                                  name={member.user.fullname}
                                />
                                <Stack gap="0">
                                  <Text fontSize="sm" fontWeight="medium">
                                    {member.user.fullname}
                                  </Text>
                                  <Text fontSize="xs" color="fg.muted">
                                    {member.user.email}
                                  </Text>
                                </Stack>
                              </HStack>
                            ))}
                          </Stack>
                        ) : (
                          <Text color="fg.muted">Aucun administrateur</Text>
                        )}
                      </Stack>
                    </SimpleGrid>
                  </FormSection>

                  <FormSection
                    title={t('admin:communities.detail.hierarchyInfo')}
                    description={t(
                      'admin:communities.detail.hierarchyInfoDesc'
                    )}
                  >
                    <SimpleGrid columns={{ base: 1, md: 2 }} gap="6">
                      <Stack>
                        <Text
                          fontSize="sm"
                          fontWeight="medium"
                          color="fg.muted"
                        >
                          Communautés parentes
                        </Text>
                        {circle.parents?.edges &&
                        circle.parents.edges.length > 0 ? (
                          <Stack gap="2">
                            {circle.parents.edges.flatMap((edge) =>
                              edge.node
                                ? [
                                    <HStack key={edge.node.id} gap="3">
                                      <Text
                                        fontSize="sm"
                                        fontWeight="medium"
                                        color="purple.500"
                                      >
                                        {edge.node.name}
                                      </Text>
                                    </HStack>,
                                  ]
                                : []
                            )}
                          </Stack>
                        ) : (
                          <Text color="fg.muted">
                            Aucune communauté parente
                          </Text>
                        )}
                      </Stack>

                      <Stack>
                        <Text
                          fontSize="sm"
                          fontWeight="medium"
                          color="fg.muted"
                        >
                          Sous-communautés
                        </Text>
                        {circle.children?.edges &&
                        circle.children.edges.length > 0 ? (
                          <Stack gap="2">
                            {circle.children.edges.flatMap((edge) =>
                              edge.node
                                ? [
                                    <HStack key={edge.node.id} gap="3">
                                      <Text
                                        fontSize="sm"
                                        fontWeight="medium"
                                        color="green.500"
                                      >
                                        {edge.node.name}
                                      </Text>
                                    </HStack>,
                                  ]
                                : []
                            )}
                          </Stack>
                        ) : (
                          <Text color="fg.muted">Aucune sous-communauté</Text>
                        )}
                      </Stack>
                    </SimpleGrid>
                  </FormSection>

                  <FormSection
                    title={t('admin:communities.detail.accountInfo')}
                    description={t('admin:communities.detail.accountInfoDesc')}
                  >
                    <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
                      <HStack>
                        <LuCalendar />
                        <Stack gap="0">
                          <Text fontSize="sm" fontWeight="medium">
                            {t('admin:communities.detail.createdAt')}
                          </Text>
                          <Text fontSize="sm" color="fg.muted">
                            {formatOptionalDate(circle.createdAt, 'EEE PP p', {
                              locale,
                            })}
                          </Text>
                        </Stack>
                      </HStack>
                      <HStack>
                        <LuCalendar />
                        <Stack gap="0">
                          <Text fontSize="sm" fontWeight="medium">
                            {t('admin:communities.detail.updatedAt')}
                          </Text>
                          <Text fontSize="sm" color="fg.muted">
                            {formatOptionalDate(circle.updatedAt, 'EEE PP p', {
                              locale,
                            })}
                          </Text>
                        </Stack>
                      </HStack>
                    </SimpleGrid>
                  </FormSection>
                </Stack>
              </Card.Body>
            </Card.Root>
          </SimpleGrid>
        </Stack>
      </Container>
    </>
  )
}
