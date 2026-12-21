import { Badge, Box, Flex, HStack, Text } from '@chakra-ui/react'
import React, { memo, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { Avatar } from '@/components/ui/avatar'
import type { MyBookingBaseQuery } from '@/graphql/api/generated'

type Booking = NonNullable<MyBookingBaseQuery['materialBooking']>
type User = NonNullable<Booking['user']>
type Material = NonNullable<Booking['material']>
type MainOwner = NonNullable<Material['mainOwner']>
type OwnerCircle = NonNullable<Material['mainOwnershipCircle']>

type BorrowerInfo = {
  name: string
  city?: string | null
  avatarUrl?: string | null
  coverUrl?: string | null
  isCircle: boolean
  context?: string
}

type LenderInfo = {
  name: string
  city?: string | null
  avatarUrl?: string | null
  coverUrl?: string | null
  isCircle: boolean
  isManagedByCurrentUser?: boolean
  context?: string
}

type BookingShowMaterialPartiesCardProps = {
  borrower: BorrowerInfo
  lender: LenderInfo
  isOwner: boolean
}

type PartyBlockProps = {
  role: string
  name: string
  city?: string | null
  avatarUrl?: string | null
  coverUrl?: string | null
  isCircle: boolean
  isManagedByCurrentUser?: boolean
}

const PartyBlock = ({
  role,
  name,
  city,
  avatarUrl,
  coverUrl,
  isCircle,
  isManagedByCurrentUser,
}: PartyBlockProps) => {
  const { t } = useTranslation()
  const coverImageUrl = useMemo(() => {
    const tmp = coverUrl?.trim()
    return tmp || '/photos/community-blured.webp'
  }, [coverUrl])

  return (
    <Box
      // Nos Communs patch (13 December 2026): one party per line on a phone, side by side
      // from md up; squeezed side by side, the names were cut letter by letter.
      flex={{ base: '1 1 100%', md: 1 }}
      minW={0}
      borderWidth="1px"
      borderRadius="3xl"
      p={4}
      bg="bg.subtle"
      borderColor={isCircle ? 'brand.500/30' : 'border.muted'}
      position="relative"
      overflow="hidden"
    >
      {coverImageUrl && isCircle && (
        <Box
          position="absolute"
          inset={0}
          bgImage={`url(${coverImageUrl})`}
          bgSize="cover"
          bgPos="center"
          opacity={0.2}
          zIndex={0}
        />
      )}
      <Box position="relative" zIndex={1}>
        <Text
          fontSize="xs"
          fontWeight="bold"
          textTransform="uppercase"
          letterSpacing="wider"
          color="fg.subtle"
          mb={3}
        >
          {role}
        </Text>
        <HStack gap={3}>
          {/* Nos Communs patch (13 December 2026): a photo or a logo only; the initials
              bubble repeated the name next to it. */}
          {avatarUrl && (
            <Avatar
              name={name}
              src={avatarUrl ?? undefined}
              size="md"
              borderRadius={isCircle ? 'md' : 'full'}
              bg={isCircle ? 'brand.400' : 'bg.emphasis'}
              color={isCircle ? 'black' : 'fg'}
              fontWeight="bold"
              flexShrink={0}
            />
          )}
          <Box minW={0}>
            <HStack gap={2} wrap="wrap">
              <Text
                fontWeight="bold"
                fontSize="md"
                lineHeight="tight"
                overflowWrap="anywhere"
              >
                {name}
              </Text>
              {isManagedByCurrentUser && (
                <Badge
                  colorPalette="brand"
                  variant="solid"
                  borderRadius="full"
                  px={2}
                  py={0.5}
                  fontSize="2xs"
                  fontWeight="bold"
                  textTransform="uppercase"
                  letterSpacing="wider"
                >
                  {t('pooling.booking.show.parties.you')}
                </Badge>
              )}
            </HStack>
            <HStack gap={1} mt={0.5} color="fg.muted">
              <Text fontSize="xs">{city}</Text>
            </HStack>
          </Box>
        </HStack>
      </Box>
    </Box>
  )
}

const BookingShowMaterialPartiesCardBase = ({
  borrower,
  lender,
  isOwner: _isOwner,
}: BookingShowMaterialPartiesCardProps) => {
  const { t } = useTranslation()

  return (
    <Flex gap={3} align="stretch" wrap={{ base: 'wrap', md: 'nowrap' }}>
      <PartyBlock
        role={t('pooling.booking.show.parties.borrower', {
          context: borrower.context,
        })}
        name={borrower.name}
        city={borrower.city}
        avatarUrl={borrower.avatarUrl}
        coverUrl={borrower.coverUrl}
        isCircle={borrower.isCircle}
      />

      {/* Nos Communs patch (13 December 2026): no « emprunte à » arrow between the two
          parties; their roles already say who lends to whom. */}
      <PartyBlock
        role={t('pooling.booking.show.parties.lender', {
          context: lender.context,
        })}
        name={lender.name}
        city={lender.city}
        avatarUrl={lender.avatarUrl}
        coverUrl={lender.coverUrl}
        isCircle={lender.isCircle}
        isManagedByCurrentUser={lender.isManagedByCurrentUser}
      />
    </Flex>
  )
}

export const BookingShowMaterialPartiesCard = memo(
  BookingShowMaterialPartiesCardBase
)

export function extractPartiesFromBooking(
  booking: Booking,
  contextOwnerIri?: string | null
): {
  borrower: BorrowerInfo
  lender: LenderInfo
} {
  const borrowerCircle = booking.circle ?? null
  const borrowerUser: User | null = booking.user ?? null
  const borrower: BorrowerInfo = borrowerCircle
    ? {
        name: borrowerCircle.name ?? '—',
        city: borrowerCircle.city,
        avatarUrl: borrowerCircle.logo?.contentUrl ?? null,
        coverUrl: borrowerCircle.cover?.contentUrl ?? null,
        isCircle: true,
        context: 'community',
      }
    : {
        name: borrowerUser?.fullname ?? borrowerUser?.firstname ?? '—',
        city: borrowerUser?.city,
        avatarUrl: borrowerUser?.avatar?.contentUrl,
        coverUrl: null,
        isCircle: false,
        context: borrowerUser?.gender ?? undefined,
      }

  const material = booking.material
  const ownerCircle: OwnerCircle | null = material?.mainOwnershipCircle ?? null
  const ownerUser: MainOwner | null = material?.mainOwner ?? null
  const ownershipIri = material?.mainOwnership?.ownerIRI ?? null
  const isCircleLender = Boolean(ownerCircle)

  const lenderName =
    ownerCircle?.name ?? ownerUser?.fullname ?? ownerUser?.firstname ?? '—'
  const lenderCity = ownerCircle?.city ?? ownerUser?.city
  const lenderAvatarUrl =
    ownerCircle?.logo?.contentUrl ?? ownerUser?.avatar?.contentUrl
  const lenderCoverUrl = isCircleLender
    ? (ownerCircle?.cover?.contentUrl ?? null)
    : null

  const isManagedByCurrentUser = Boolean(
    contextOwnerIri && ownershipIri && contextOwnerIri === ownershipIri
  )

  const lender: LenderInfo = {
    name: lenderName,
    city: lenderCity,
    avatarUrl: lenderAvatarUrl,
    coverUrl: lenderCoverUrl ?? null,
    isCircle: isCircleLender,
    isManagedByCurrentUser,
    context: isCircleLender ? 'community' : (ownerUser?.gender ?? undefined),
  }

  return { borrower, lender }
}

export type { BorrowerInfo, LenderInfo }
