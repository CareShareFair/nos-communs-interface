import {
  AspectRatio,
  Box,
  Button,
  Card,
  Center,
  Flex,
  Heading,
  HStack,
  Image,
  Stack,
  Text,
} from '@chakra-ui/react'
import {
  getMaterialThumbnailImageFitProps,
  isImagePlaceholderSrc,
  materialmainPicture,
  useImagePlaceholder,
  useImagePlaceholderBackdropGradient,
} from '@utils/image'
import type { ReactNode, SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { FaBoxArchive } from 'react-icons/fa6'
import { LuChevronRight } from 'react-icons/lu'

import { InsuranceCertificateBadge } from '@/components/atoms/InsuranceCertificateBadge/InsuranceCertificateBadge'
import { BookingStatusBadge } from '@/components/molecules/Booking/BookingStatusBadge'
import { CircleLogo } from '@/components/molecules/User/Circle/CircleLogo'
import { Avatar } from '@/components/ui/avatar'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Tag } from '@/components/ui/tag'
import { BookingTable__MaterialBookingFragment } from '@/graphql/api/generated'
import { useContextualPath } from '@/hooks/useContextualPath'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'
import { isArchivedBookingStatus } from '@/utils/booking/isArchivedBookingStatus'
import { datePeriodText } from '@/utils/datePeriodText'
import { extractIdFromIri } from '@/utils/extractIdFromIri'
import { isInsuranceCertificateValid } from '@/utils/insuranceCertificate'

interface BookingCardProps {
  booking: BookingTable__MaterialBookingFragment
  side?: 'owner' | 'applicant'
  showViewButton?: boolean
  showStatusTag?: boolean
  previewMode?: boolean
  wholeCardLinksToBookingDetail?: boolean
  /** Fired when the whole-card link is activated (e.g. dismiss surrounding toast). */
  onWholeCardLinkClick?: () => void
  /** Fill grid cell height (flex column layout). */
  fillHeight?: boolean
  /** Override the computed date period label (e.g. for recurring bookings). */
  datePeriodOverride?: string
  /** Status actions (accept, refuse…), kept clear of the card's own click handling. */
  actions?: ReactNode
}

// A parent may navigate on press (SelectableCard): presses on the actions, and on the dialogs
// they open (React events bubble through portals), must not reach it.
const stopPress = (event: SyntheticEvent) => event.stopPropagation()
const STOP_PRESS = {
  onClick: stopPress,
  onMouseDown: stopPress,
  onMouseUp: stopPress,
  onTouchStart: stopPress,
  onTouchEnd: stopPress,
  onKeyDown: stopPress,
}

/**
 * The names of the footer wrap per word and stop at two lines: in a toast (`word-break:
 * break-word` of react-toastify) they would otherwise break letter by letter when the card
 * is narrow.
 */
const NAME_BOX = {
  wordBreak: 'normal',
  overflowWrap: 'normal',
} as const

export const BookingCard = ({
  booking,
  side = 'applicant',
  showViewButton = true,
  showStatusTag = false,
  previewMode = false,
  wholeCardLinksToBookingDetail = false,
  onWholeCardLinkClick,
  fillHeight = false,
  datePeriodOverride,
  actions,
}: BookingCardProps) => {
  const { t, i18n } = useTranslation()
  const { generateContextualPath } = useContextualPath()
  const bgAccent = useColorModeValue('gray.100', 'gray.800')
  const badgeBg = useColorModeValue('white', 'gray.800')
  // "yellow-ink": readable yellow accent on light/dark surfaces (the bright
  // brand.400 brand color is illegible as text on a light card).
  const yellowInk = useColorModeValue('brand.700', 'brand.300')
  const placeholderImage = useImagePlaceholder()
  const placeholderBackdrop = useImagePlaceholderBackdropGradient()

  if (!booking.material) {
    return null
  }

  const picture = booking.material
    ? materialmainPicture(booking.material, placeholderImage)
    : null

  const owner = booking.material?.mainOwner
  const ownerCircle = booking.material?.mainOwnershipCircle
  const effectiveEndDate =
    booking.periods && booking.periods.length > 0
      ? booking.periods[booking.periods.length - 1].endDate
      : booking.endDate
  const datePeriod =
    datePeriodOverride ||
    (booking
      ? datePeriodText(booking.startDate, effectiveEndDate, t, i18n.language)
      : '')

  const displayName = booking.circle
    ? `${booking.circle.name} (${t('pooling.booking.via')} ${booking.user?.fullname || ''})`
    : booking.user?.fullname || ''

  const bookingDetailPath = generateContextualPath('bookingShow', {
    id: extractIdFromIri(booking.id),
  })

  const archivedVisual = isArchivedBookingStatus(booking.status)

  const card = (
    <Card.Root
      overflow="hidden"
      variant="elevated"
      boxShadow="lg"
      bg={bgAccent}
      rounded="2xl"
      transition={previewMode ? undefined : 'all 0.2s'}
      cursor={wholeCardLinksToBookingDetail ? 'pointer' : undefined}
      h={fillHeight ? 'full' : undefined}
      minH={fillHeight ? 0 : undefined}
      display={fillHeight ? 'flex' : undefined}
      flexDirection={fillHeight ? 'column' : undefined}
      _hover={
        previewMode
          ? undefined
          : {
              transform: 'translateY(-2px)',
              boxShadow: 'xl',
            }
      }
    >
      {archivedVisual ? (
        <Box
          px={4}
          py={2.5}
          bg="orange.subtle"
          borderBottomWidth="1px"
          borderColor="orange.muted"
        >
          <HStack gap={2} color="orange.fg">
            <FaBoxArchive aria-hidden />
            <Text fontSize="sm" fontWeight="semibold">
              {t('pooling.booking.archivedRibbon')}
            </Text>
          </HStack>
        </Box>
      ) : null}
      {picture && (
        <Card.Header p="0" position="relative">
          <AspectRatio ratio={16 / 9} w="full">
            <Center
              w="full"
              h="full"
              bg={isImagePlaceholderSrc(picture) ? 'transparent' : 'bg.muted'}
              color="fg.subtle"
            >
              <Box w="full" h="full">
                <Image
                  src={picture}
                  // Decorative: the material's name is the card's title.
                  alt=""
                  w="full"
                  h="full"
                  bg="white"
                  {...getMaterialThumbnailImageFitProps(picture)}
                />
              </Box>
            </Center>
          </AspectRatio>
          {showStatusTag && (
            <HStack
              position="absolute"
              top="3"
              left="3"
              gap={2}
              flexWrap="wrap"
            >
              <BookingStatusBadge
                status={booking.status}
                variant="solid"
                size="sm"
              />
              {archivedVisual ? (
                <Tag size="sm" colorPalette="orange" variant="solid">
                  {t('pooling.booking.archivedBadge')}
                </Tag>
              ) : null}
            </HStack>
          )}
        </Card.Header>
      )}
      <Card.Body
        gap={{ base: '5', md: '6' }}
        flex={fillHeight ? 1 : undefined}
        display={fillHeight ? 'flex' : undefined}
        flexDirection={fillHeight ? 'column' : undefined}
        minH={fillHeight ? 0 : undefined}
      >
        <Stack gap="3" flex="1">
          <Stack>
            <Text textStyle="sm" fontWeight="medium" color={yellowInk}>
              {t('pooling.booking.show.title', {
                datePeriod,
                user: displayName,
              })}
            </Text>
            <Heading textStyle="xl">
              {wholeCardLinksToBookingDetail ? (
                booking.material.name
              ) : (
                <Link
                  to={generatePath(PoolingRoutes.Show, {
                    slug: booking.material.slug,
                  })}
                >
                  {booking.material.name}
                </Link>
              )}
            </Heading>
            {booking.requestedQuantity != null &&
              booking.requestedQuantity > 1 && (
                <Text textStyle="sm" color="fg.muted">
                  {t('pooling.booking.unitsCount', {
                    count: booking.requestedQuantity,
                  })}
                </Text>
              )}
          </Stack>
        </Stack>
      </Card.Body>
      <Card.Footer mt={fillHeight ? 'auto' : undefined}>
        <Flex direction="column" gap={3} w="full" minW={0}>
          {actions ? (
            <Box cursor="default" {...STOP_PRESS}>
              {actions}
            </Box>
          ) : null}
          <Flex gap="3" align="center" justify="center" wrap="wrap">
            {booking.circle ? (
              <HStack gap="3">
                <Box pos="relative" display="inline-block" flexShrink={0}>
                  <CircleLogo circle={booking.circle} />
                  {isInsuranceCertificateValid(
                    (booking.circle as any).insuranceCertificateDocument
                  ) && (
                    <Box
                      pos="absolute"
                      bottom="-2px"
                      right="-2px"
                      bg={badgeBg}
                      borderRadius="full"
                      w="1.2em"
                      h="1.2em"
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                      boxShadow="sm"
                    >
                      <InsuranceCertificateBadge
                        insuranceCertificate={
                          (booking.circle as any).insuranceCertificateDocument
                        }
                        size="0.8em"
                      />
                    </Box>
                  )}
                </Box>
                <Box textStyle="sm" minW={0} {...NAME_BOX}>
                  <Text fontWeight="medium" lineClamp={2}>
                    {booking.circle.name}
                  </Text>
                  {booking.user && (
                    <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                      {t('pooling.booking.via')} {booking.user.fullname}
                    </Text>
                  )}
                </Box>
              </HStack>
            ) : booking.user ? (
              <HStack gap="3">
                <Box pos="relative" display="inline-block" flexShrink={0}>
                  <Avatar
                    name={booking.user.fullname}
                    src={booking.user.avatar?.contentUrl}
                  />
                  {isInsuranceCertificateValid(
                    (booking.user as any).insuranceCertificateDocument
                  ) && (
                    <Box
                      pos="absolute"
                      bottom="-2px"
                      right="-2px"
                      bg={badgeBg}
                      borderRadius="full"
                      w="1.2em"
                      h="1.2em"
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                      boxShadow="sm"
                    >
                      <InsuranceCertificateBadge
                        insuranceCertificate={
                          (booking.user as any).insuranceCertificateDocument
                        }
                        user={booking.user}
                        context="user"
                        size="0.8em"
                      />
                    </Box>
                  )}
                </Box>
                <Box textStyle="sm" minW={0} {...NAME_BOX}>
                  <Text fontWeight="medium" lineClamp={2}>
                    {booking.user.fullname}
                  </Text>
                </Box>
              </HStack>
            ) : null}
            <Box color={yellowInk} display="flex" alignItems="center">
              <LuChevronRight size={24} />
            </Box>
            {ownerCircle ? (
              <HStack gap="3">
                <Box pos="relative" display="inline-block" flexShrink={0}>
                  <CircleLogo circle={ownerCircle} />
                  {isInsuranceCertificateValid(
                    (ownerCircle as any).insuranceCertificateDocument
                  ) && (
                    <Box
                      pos="absolute"
                      bottom="-2px"
                      right="-2px"
                      bg={badgeBg}
                      borderRadius="full"
                      w="1.2em"
                      h="1.2em"
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                      boxShadow="sm"
                    >
                      <InsuranceCertificateBadge
                        insuranceCertificate={
                          (ownerCircle as any).insuranceCertificateDocument
                        }
                        size="0.8em"
                      />
                    </Box>
                  )}
                </Box>
                <Box textStyle="sm" minW={0} {...NAME_BOX}>
                  <Text fontWeight="medium" lineClamp={2}>
                    {ownerCircle.name}
                  </Text>
                </Box>
              </HStack>
            ) : owner ? (
              <HStack gap="3">
                <Box pos="relative" display="inline-block" flexShrink={0}>
                  <Avatar src={owner.avatar?.contentUrl} />
                  {isInsuranceCertificateValid(
                    (owner as any).insuranceCertificateDocument
                  ) && (
                    <Box
                      pos="absolute"
                      bottom="-2px"
                      right="-2px"
                      bg={badgeBg}
                      borderRadius="full"
                      w="1.2em"
                      h="1.2em"
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                      boxShadow="sm"
                    >
                      <InsuranceCertificateBadge
                        insuranceCertificate={
                          (owner as any).insuranceCertificateDocument
                        }
                        user={owner}
                        context="user"
                        size="0.8em"
                      />
                    </Box>
                  )}
                </Box>
                <Box textStyle="sm" minW={0} {...NAME_BOX}>
                  <Text fontWeight="medium" lineClamp={2}>
                    {owner.fullname}
                  </Text>
                </Box>
              </HStack>
            ) : null}
          </Flex>
          {showViewButton && !wholeCardLinksToBookingDetail ? (
            <Button asChild variant="outline" flex="1">
              <Link to={bookingDetailPath}>{t('global:see')}</Link>
            </Button>
          ) : null}
        </Flex>
      </Card.Footer>
    </Card.Root>
  )

  if (wholeCardLinksToBookingDetail) {
    return (
      <Link
        to={bookingDetailPath}
        onClick={() => {
          onWholeCardLinkClick?.()
        }}
        style={{
          display: 'block',
          textDecoration: 'none',
          color: 'inherit',
        }}
        aria-label={`${t('global:see')} — ${booking.material.name}`}
      >
        {card}
      </Link>
    )
  }

  return card
}
