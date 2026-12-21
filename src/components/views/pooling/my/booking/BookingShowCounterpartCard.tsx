import {
  Box,
  ClipboardRoot,
  HStack,
  Link,
  Separator,
  Text,
  VStack,
} from '@chakra-ui/react'
import React, { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBuilding2, LuMail, LuMapPin, LuPhone, LuUser } from 'react-icons/lu'

import { Avatar } from '@/components/ui/avatar'
import { ClipboardButton } from '@/components/ui/clipboard'
import type { MyBookingBaseQuery } from '@/graphql/api/generated'
import {
  CirclePermissionType,
  CommunicationMode,
} from '@/graphql/api/generated'
import { CommunitiesRoutes, UserRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link as RouterLink } from '@/routing'

type Booking = NonNullable<MyBookingBaseQuery['materialBooking']>
type BookingUser = NonNullable<Booking['user']>
type BookingCircle = NonNullable<Booking['circle']>
type MainOwner = NonNullable<NonNullable<Booking['material']>['mainOwner']>
type MainOwnershipUser = NonNullable<
  NonNullable<Booking['material']>['mainOwnershipUser']
>
type MainOwnershipCircle = NonNullable<
  NonNullable<Booking['material']>['mainOwnershipCircle']
>

type MembershipNode = NonNullable<
  NonNullable<
    NonNullable<NonNullable<BookingCircle['memberships']>['edges']>[number]
  >['node']
>

type ContactableUser = {
  fullname: string
  email: string
  phoneNumber?: any
  avatar?: { contentUrl?: string | null } | null
  settings?: { preferedCommunicationMode: CommunicationMode } | null
}

type ContactItemProps = {
  user: ContactableUser
}

const ContactItem = ({ user }: ContactItemProps) => {
  const mode = user.settings?.preferedCommunicationMode
  if (!mode) return null

  const value =
    mode === CommunicationMode.Email
      ? user.email
      : user.phoneNumber
        ? `+${user.phoneNumber.countryCode}${String(user.phoneNumber.nationalNumber).replace(/^0+/, '')}`
        : null

  if (!value) return null

  return (
    <HStack gap={2} wrap="nowrap">
      <Avatar
        name={user.fullname}
        src={user.avatar?.contentUrl ?? undefined}
        size="xs"
        flexShrink={0}
      />
      <Box minW={0} flex={1}>
        <Text fontSize="xs" fontWeight="medium" lineClamp={1}>
          {user.fullname}
        </Text>
        <HStack gap={1} mt={0.5}>
          {mode === CommunicationMode.Email ? (
            <LuMail size={11} />
          ) : (
            <LuPhone size={11} />
          )}
          <Text fontSize="xs" color="fg.muted" lineClamp={1}>
            {value}
          </Text>
          <ClipboardRoot value={value}>
            <ClipboardButton size="2xs" variant="ghost" />
          </ClipboardRoot>
        </HStack>
      </Box>
    </HStack>
  )
}

type UserCounterpartProps = {
  user: BookingUser | MainOwner | MainOwnershipUser
  roleLabel: string
}

const UserCounterpart = ({ user, roleLabel }: UserCounterpartProps) => {
  const communicationMode = user.settings?.preferedCommunicationMode
  const hasContact = Boolean(
    communicationMode &&
    (communicationMode === CommunicationMode.Email
      ? user.email
      : user.phoneNumber)
  )

  const bio = 'bio' in user ? (user.bio ?? null) : null
  const slug = 'slug' in user ? user.slug : null
  const profilePath = slug ? generatePath(UserRoutes.Profile, { slug }) : null

  return (
    <VStack align="stretch" gap={3}>
      <HStack gap={3}>
        <Avatar
          name={user.fullname}
          src={user.avatar?.contentUrl ?? undefined}
          size="lg"
          flexShrink={0}
        />
        <Box minW={0}>
          <Text
            fontSize="xs"
            fontWeight="bold"
            textTransform="uppercase"
            letterSpacing="wider"
            color="fg.subtle"
            mb={0.5}
          >
            {roleLabel}
          </Text>
          <Text fontWeight="bold" fontSize="md" lineClamp={1}>
            {profilePath ? (
              <Link asChild color="fg" textDecoration="none">
                <RouterLink to={profilePath}>{user.fullname}</RouterLink>
              </Link>
            ) : (
              user.fullname
            )}
          </Text>
          {'city' in user && user.city && (
            <HStack gap={1} color="fg.muted" mt={0.5}>
              <LuMapPin size={12} />
              <Text fontSize="xs">{user.city}</Text>
            </HStack>
          )}
        </Box>
      </HStack>

      {bio && (
        <Text fontSize="sm" color="fg.muted" lineClamp={3}>
          {bio}
        </Text>
      )}

      {hasContact && (
        <>
          <Separator />
          <ContactItem user={user as ContactableUser} />
        </>
      )}
    </VStack>
  )
}

function getContactableAdmins(
  memberships: BookingCircle['memberships'] | MainOwnershipCircle['memberships']
): MembershipNode[] {
  return (memberships?.edges ?? [])
    .map((e) => e?.node)
    .filter((n): n is MembershipNode => n != null)
    .filter(
      (n) =>
        n.permission === CirclePermissionType.Owner ||
        n.permission === CirclePermissionType.Administrator
    )
    .filter((n) => {
      const mode = n.user.settings?.preferedCommunicationMode
      if (!mode) return false
      if (mode === CommunicationMode.Email) return Boolean(n.user.email)
      return Boolean(n.user.phoneNumber)
    })
}

type CircleCounterpartProps = {
  circle: BookingCircle | MainOwnershipCircle
  roleLabel: string
}

const CircleCounterpart = ({ circle, roleLabel }: CircleCounterpartProps) => {
  const { t } = useTranslation()

  const contactableAdmins = getContactableAdmins(circle.memberships)
  const coverUrl = circle.cover?.contentUrl?.trim()
  const description = 'description' in circle ? circle.description : null
  const website = 'website' in circle ? circle.website : null
  const circlePath = generatePath(CommunitiesRoutes.Show, { slug: circle.slug })

  return (
    <VStack align="stretch" gap={3}>
      <Box position="relative" overflow="hidden" borderRadius="xl">
        {coverUrl && (
          <Box
            position="absolute"
            inset={0}
            bgImage={`url(${coverUrl})`}
            bgSize="cover"
            bgPos="center"
            opacity={0.15}
            zIndex={0}
          />
        )}
        <HStack gap={3} position="relative" zIndex={1} p={coverUrl ? 3 : 0}>
          <Avatar
            name={circle.name}
            src={circle.logo?.contentUrl ?? undefined}
            size="lg"
            borderRadius="md"
            bg="brand.solid"
            color="brand.contrast"
            fontWeight="bold"
            flexShrink={0}
          />
          <Box minW={0}>
            <Text
              fontSize="xs"
              fontWeight="bold"
              textTransform="uppercase"
              letterSpacing="wider"
              color="fg.subtle"
              mb={0.5}
            >
              {roleLabel}
            </Text>
            <Text fontWeight="bold" fontSize="md" lineClamp={1}>
              <Link asChild color="fg" textDecoration="none">
                <RouterLink to={circlePath}>{circle.name}</RouterLink>
              </Link>
            </Text>
            {circle.city && (
              <HStack gap={1} color="fg.muted" mt={0.5}>
                <LuMapPin size={12} />
                <Text fontSize="xs">{circle.city}</Text>
              </HStack>
            )}
          </Box>
        </HStack>
      </Box>

      {description && (
        <Text fontSize="sm" color="fg.muted" lineClamp={3}>
          {description}
        </Text>
      )}

      {contactableAdmins.length > 0 && (
        <>
          <Separator />
          <Text
            fontSize="xs"
            fontWeight="bold"
            textTransform="uppercase"
            letterSpacing="wider"
            color="fg.subtle"
          >
            <HStack gap={1}>
              <LuUser size={12} />
              {t('pooling.booking.show.discussion.admins')}
            </HStack>
          </Text>
          <VStack align="stretch" gap={2}>
            {contactableAdmins.map((admin) => (
              <ContactItem key={admin.id} user={admin.user} />
            ))}
          </VStack>
        </>
      )}

      {website && (
        <>
          <Separator />
          <HStack gap={2}>
            <LuBuilding2 size={14} />
            <Link
              href={website}
              target="_blank"
              rel="noopener noreferrer"
              fontSize="sm"
              color="brand.fg"
              textDecoration="underline"
              lineClamp={1}
            >
              {website}
            </Link>
          </HStack>
        </>
      )}
    </VStack>
  )
}

export type CounterpartData =
  | {
      type: 'user'
      data: BookingUser | MainOwner | MainOwnershipUser
      roleLabel: string
    }
  | {
      type: 'circle'
      data: BookingCircle | MainOwnershipCircle
      roleLabel: string
    }

type BookingShowCounterpartCardProps = {
  counterpart: CounterpartData
}

const BookingShowCounterpartCardBase = ({
  counterpart,
}: BookingShowCounterpartCardProps) => {
  return (
    <Box
      borderWidth="1px"
      borderRadius="2xl"
      p={4}
      bg="bg.panel"
      h="fit-content"
    >
      {counterpart.type === 'user' ? (
        <UserCounterpart
          user={counterpart.data}
          roleLabel={counterpart.roleLabel}
        />
      ) : (
        <CircleCounterpart
          circle={counterpart.data}
          roleLabel={counterpart.roleLabel}
        />
      )}
    </Box>
  )
}

export const BookingShowCounterpartCard = memo(BookingShowCounterpartCardBase)
