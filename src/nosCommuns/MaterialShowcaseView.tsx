/*
 * Nos Communs (13 décembre 2026), chantier 5 du lot 1 « qui voit quoi » : la page d'un objet
 * « en vitrine publique » pour qui n'est pas membre d'une communauté avec qui il est partagé
 * (ou sans compte). L'API ne lui donne que la version publique (photos, nom, catégorie,
 * marque, modèle, description, prénom du propriétaire) : ni prix, ni communauté, ni
 * réservation. Emprunter passe par les communautés de l'objet.
 */
import {
  Badge,
  Box,
  Container,
  Grid,
  HStack,
  Heading,
  Image,
  Stack,
  Text,
} from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuGlobe } from 'react-icons/lu'

import { useAuth } from '@/auth/useAuth'
import { Meta } from '@/components/atoms/Meta/Meta'
import { Button } from '@/components/ui/button'
import { PoolingRoutes, UserRoutes } from '@/routes/_hooks/routes.enum'
import { Link, useLocation } from '@/routing'

import { ListingBadge } from './ListingBadge'
import { isGiftOrSale } from './listingType'

type ShowcaseMaterial = {
  name?: string | null
  brand?: string | null
  model?: string | null
  description?: string | null
  showcaseOwnerName?: string | null
  listingType?: string | null
  indicativePriceInCents?: number | null
  category?: { name?: string | null } | null
  images?: {
    edges?: Array<{
      node?: { id: string; contentUrl?: string | null } | null
    } | null> | null
  } | null
}

export const MaterialShowcaseView = ({
  material,
}: {
  material: ShowcaseMaterial
}) => {
  const { t } = useTranslation()
  const { user, loading } = useAuth()
  const { pathname, search } = useLocation()
  const isVisitor = !user && !loading
  // Nos Communs (chantier 6) : un don ou une vente s'obtient, il ne s'emprunte pas.
  const obtain = isGiftOrSale(material.listingType)

  const images = (material.images?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((node): node is { id: string; contentUrl: string } =>
      Boolean(node?.contentUrl)
    )
  const [current, setCurrent] = useState(0)
  const shown = images[current] ?? images[0]
  const brandModel = [material.brand, material.model]
    .filter(Boolean)
    .join(' · ')

  return (
    <Container maxW="5xl" py={{ base: 4, md: 8 }} px={4}>
      <Meta title={material.name ?? ''} />
      <Grid
        templateColumns={{ base: '1fr', md: '1fr 1fr' }}
        gap={{ base: 5, md: 8 }}
      >
        <Box minW={0}>
          {shown ? (
            <Image
              src={shown.contentUrl}
              alt={material.name ?? ''}
              w="full"
              aspectRatio={1}
              objectFit="cover"
              borderRadius="xl"
            />
          ) : (
            <Box w="full" aspectRatio={1} borderRadius="xl" bg="bg.muted" />
          )}
          {images.length > 1 && (
            <HStack gap={2} mt={2} wrap="wrap">
              {images.map((image, index) => (
                <Box
                  as="button"
                  key={image.id}
                  onClick={() => setCurrent(index)}
                  borderWidth="2px"
                  borderColor={index === current ? 'brand.500' : 'transparent'}
                  borderRadius="md"
                  overflow="hidden"
                  aria-label={t('pooling.showcase.photo', { index: index + 1 })}
                >
                  <Image
                    src={image.contentUrl}
                    alt=""
                    boxSize="56px"
                    objectFit="cover"
                  />
                </Box>
              ))}
            </HStack>
          )}
        </Box>

        <Stack gap={4} minW={0}>
          <HStack gap={2} wrap="wrap">
            <Badge
              colorPalette="brand"
              variant="subtle"
              borderRadius="full"
              px={3}
              py={1}
            >
              <LuGlobe />
              {t('pooling.showcase.badge')}
            </Badge>
            <ListingBadge
              listingType={material.listingType}
              indicativePriceInCents={material.indicativePriceInCents}
            />
            {material.category?.name && (
              <Badge variant="outline" borderRadius="full" px={3} py={1}>
                {material.category.name}
              </Badge>
            )}
          </HStack>
          <Box>
            <Heading as="h1" size="2xl" overflowWrap="anywhere">
              {material.name}
            </Heading>
            {brandModel && (
              <Text color="fg.muted" fontSize="sm">
                {brandModel}
              </Text>
            )}
          </Box>
          {material.showcaseOwnerName && (
            <Text>
              {t('pooling.showcase.offeredBy', {
                name: material.showcaseOwnerName,
              })}
            </Text>
          )}
          {material.description && (
            <Text whiteSpace="pre-line" overflowWrap="anywhere">
              {material.description}
            </Text>
          )}

          <Box
            borderWidth="1px"
            borderColor="border.muted"
            borderRadius="xl"
            p={4}
          >
            <Text fontWeight="semibold" mb={1}>
              {t(
                obtain
                  ? 'pooling.showcase.howTo.titleObtain'
                  : 'pooling.showcase.howTo.title'
              )}
            </Text>
            <Text fontSize="sm" color="fg.muted">
              {t(
                isVisitor
                  ? obtain
                    ? 'pooling.showcase.howTo.visitorObtain'
                    : 'pooling.showcase.howTo.visitor'
                  : obtain
                    ? 'pooling.showcase.howTo.memberObtain'
                    : 'pooling.showcase.howTo.member'
              )}
            </Text>
            <HStack gap={3} mt={3} wrap="wrap">
              {isVisitor && (
                <Button asChild colorPalette="brand" size="sm">
                  <Link
                    to={`${UserRoutes.Login}?from=${encodeURIComponent(pathname + search)}`}
                  >
                    {t('pooling.showcase.login')}
                  </Link>
                </Button>
              )}
              <Button asChild variant="outline" size="sm">
                <Link to={PoolingRoutes.Search}>
                  {t('pooling.showcase.backToSearch')}
                </Link>
              </Button>
            </HStack>
          </Box>
        </Stack>
      </Grid>
    </Container>
  )
}
