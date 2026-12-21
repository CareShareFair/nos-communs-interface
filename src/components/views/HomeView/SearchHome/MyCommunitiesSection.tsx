import { Box, HStack, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { Avatar } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { type CircleLogoFragment, CommunityType } from '@/graphql/api/generated'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

import {
  communitySearchUrl,
  communityTypeKey,
  type HomeCommunity,
} from './searchHome'
import { SearchHomeSection } from './SearchHomeSection'

export type HomeCommunityCircle = CircleLogoFragment & {
  slug: string
  name: string
  type?: CommunityType | null
  customTypeLabel?: string | null
}

type Props = {
  communities: HomeCommunity<HomeCommunityCircle>[]
  loading: boolean
}

/** Beyond this, the section links to "My communities" instead of growing. */
const MAX_COMMUNITIES = 6

const CommunityTile = ({
  community: { circle, role, count },
}: {
  community: HomeCommunity<HomeCommunityCircle>
}) => {
  const { t } = useTranslation()
  const typeKey = communityTypeKey(circle.type)
  const typeLabel =
    circle.type === CommunityType.Other && circle.customTypeLabel?.trim()
      ? circle.customTypeLabel
      : typeKey && t(typeKey)
  const meta = [
    typeLabel,
    t(`home.search.communities.role.${role}`),
    count !== null && t('home.search.communities.materials', { count }),
  ].filter(Boolean)

  return (
    <Link
      to={communitySearchUrl(circle.slug)}
      style={{ display: 'flex', height: '100%' }}
    >
      <HStack
        as="span"
        flex="1"
        gap={{ base: 3, md: 3.5 }}
        rounded={{ base: '2xl', md: '1.125rem' }}
        borderWidth="2px"
        borderColor="border.muted"
        bg="bg.panel"
        color="fg"
        px={{ base: 3.5, md: 4 }}
        py={{ base: 3, md: 3.5 }}
        minH="11"
        transition="border-color 0.15s"
        _hover={{ borderColor: 'brand.solid' }}
        css={{
          'a:focus-visible > &': {
            outline: '3px solid',
            outlineColor: 'var(--chakra-colors-brand-border)',
            outlineOffset: '2px',
            borderColor: 'brand.solid',
          },
        }}
      >
        {/* Logo, or the initials of the community on the brand colour. */}
        <Avatar
          name={circle.name}
          src={circle.logo?.contentUrl ?? undefined}
          boxSize={{ base: '10', md: '11' }}
          flexShrink={0}
          bg="brand.solid"
          color="brand.contrast"
          fontWeight="extrabold"
          aria-hidden
        />
        <Stack as="span" gap={0.5} minW={0}>
          <Text
            as="span"
            fontWeight="bold"
            textStyle={{ base: 'sm', md: 'md' }}
            truncate
          >
            {circle.name}
          </Text>
          <Text as="span" textStyle="xs" color="fg.muted">
            {meta.join(' · ')}
          </Text>
        </Stack>
      </HStack>
    </Link>
  )
}

/**
 * My communities with their type, my role and their counter in the empty search, each opening
 * `/pooling?in=c:<slug>`.
 */
export const MyCommunitiesSection = ({ communities, loading }: Props) => {
  const { t } = useTranslation()

  if (!loading && communities.length === 0) {
    return null
  }

  return (
    <SearchHomeSection
      id="search-home-my-communities"
      title={t('home.search.communities.title')}
      action={
        communities.length > MAX_COMMUNITIES
          ? {
              to: CommunitiesRoutes.MyCommunities,
              label: t('home.search.seeAll'),
              ariaLabel: t('home.search.communities.seeAll'),
            }
          : undefined
      }
    >
      <SimpleGrid
        as="ul"
        listStyleType="none"
        gridTemplateColumns={{
          base: 'minmax(0, 1fr)',
          md: 'repeat(auto-fill, minmax(280px, 1fr))',
        }}
        gap={{ base: 2.5, md: 3.5 }}
      >
        {communities.length === 0
          ? Array.from({ length: 2 }).map((_, index) => (
              <Box as="li" key={index}>
                <Skeleton height="18" rounded="2xl" />
              </Box>
            ))
          : communities.slice(0, MAX_COMMUNITIES).map((community) => (
              <Box as="li" key={community.circle.slug}>
                <CommunityTile community={community} />
              </Box>
            ))}
      </SimpleGrid>
    </SearchHomeSection>
  )
}
