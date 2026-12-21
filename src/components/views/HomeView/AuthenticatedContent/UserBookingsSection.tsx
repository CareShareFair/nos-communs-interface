import { useQuery } from '@apollo/client/react'
import {
  Box,
  HStack,
  SegmentGroup,
  useBreakpointValue,
  VStack,
} from '@chakra-ui/react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BsCalendar2Week } from 'react-icons/bs'
import { FaInbox, FaList, FaPaperPlane, FaSearch } from 'react-icons/fa'

import { useAuth } from '@/auth/useAuth'
import { PrimaryButton } from '@/components/atoms/Button'
import { H2 } from '@/components/atoms/Heading'
import { EmphasisText } from '@/components/atoms/Text/EmphasisText'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Skeleton } from '@/components/ui/skeleton'
import { SearchHomeSection } from '@/components/views/HomeView/SearchHome/SearchHomeSection'
import { viewFilters } from '@/components/views/pooling/my/booking/list/bookingListViews'
import type { MyBookingRow } from '@/components/views/pooling/my/booking/list/types'
import { BookingScope, MyBookingsListDocument } from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'
import { getPreferredMyBookingsListPath } from '@/utils/myBookingsNavigationPreference'

import { UserBookingsSectionSkeleton } from './HomeContentSkeletons'
import { UserBookingsList } from './UserBookingsList'

/*
 * Nos Communs (17 décembre 2026) : en liste, les lignes de « Mes réservations » (même requête,
 * même ordre : la plus proche d'abord), un seul bouton par ligne pour l'étape suivante.
 */
const ACTIVE_VIEW = viewFilters('all')

interface Props {
  maxItems?: number
  /**
   * `showcase`: centred title and buttons (welcome home). `section`: a section of the connected
   * home, left-aligned under the shared heading, "See all" beside it.
   */
  layout?: 'showcase' | 'section'
}
export const UserBookingsSection = ({
  maxItems = 5,
  layout = 'showcase',
}: Props) => {
  const asSection = layout === 'section'
  const { t } = useTranslation()
  const isMobile = useBreakpointValue({ base: true, md: false })
  const { user } = useAuth()
  const { isCircle } = useContext()
  const [viewMode, setViewMode] = useState<BookingScope>(
    BookingScope.AsApplicant
  )
  const titleColor = useColorModeValue('brand.500', 'brand.300')
  const emptyTextColor = useColorModeValue('brand.500', 'brand.300')

  // Query for user's own requests - always fetch but cache results
  // In circle context, the query will automatically use the circle context
  const {
    data: requestsData,
    loading: requestsLoading,
    error: requestsError,
  } = useQuery(MyBookingsListDocument, {
    variables: {
      first: maxItems,
      statuses: ACTIVE_VIEW.statuses,
      order: ACTIVE_VIEW.order,
      scope: BookingScope.AsApplicant,
    },
    skip: !user && !isCircle,
    fetchPolicy: 'cache-and-network', // Keep cached data when switching modes
  })

  const {
    data: receivedData,
    loading: receivedLoading,
    error: receivedError,
  } = useQuery(MyBookingsListDocument, {
    variables: {
      first: maxItems,
      statuses: ACTIVE_VIEW.statuses,
      order: ACTIVE_VIEW.order,
      scope: BookingScope.AsOwner,
    },
    skip: !user && !isCircle,
    fetchPolicy: 'cache-and-network', // Keep cached data when switching modes
  })

  // Only show loading for the currently active mode
  const isLoading =
    viewMode === BookingScope.AsApplicant ? requestsLoading : receivedLoading
  const error =
    viewMode === BookingScope.AsApplicant ? requestsError : receivedError

  const bookings = useMemo(() => {
    const data =
      viewMode === BookingScope.AsApplicant ? requestsData : receivedData
    return (data?.materialBookings?.edges ?? [])
      .map((edge) => edge?.node)
      .filter((booking): booking is MyBookingRow => booking != null)
  }, [viewMode, requestsData, receivedData])

  const context = isCircle ? 'circle' : undefined

  const activeEdgesLen =
    viewMode === BookingScope.AsApplicant
      ? (requestsData?.materialBookings?.edges?.length ?? 0)
      : (receivedData?.materialBookings?.edges?.length ?? 0)
  const activeError =
    viewMode === BookingScope.AsApplicant ? requestsError : receivedError

  const showBookingsSkeleton =
    Boolean(user || isCircle) &&
    isLoading &&
    activeEdgesLen === 0 &&
    !activeError

  const title = t('home.authenticated.myBookings.title', { context })
  const allBookingsPath = getPreferredMyBookingsListPath()

  if (showBookingsSkeleton && asSection) {
    return (
      <SearchHomeSection id="home-my-bookings" title={title}>
        <Skeleton h="64" rounded="2xl" />
      </SearchHomeSection>
    )
  }

  if (showBookingsSkeleton) {
    return (
      <UserBookingsSectionSkeleton
        title={<EmphasisText color={titleColor}>{title}</EmphasisText>}
        maxItems={maxItems}
        isMobile={isMobile}
      />
    )
  }

  const body = (
    <>
      {/* Toggle between My Requests and Requests Received */}
      <SegmentGroup.Root
        value={viewMode}
        size="sm"
        colorPalette="brand"
        onValueChange={(details) => {
          if (details.value) {
            setViewMode(details.value as BookingScope)
          }
        }}
      >
        <SegmentGroup.Indicator />
        <SegmentGroup.Items
          items={[
            {
              value: BookingScope.AsApplicant,
              label: (
                <HStack gap={2}>
                  <FaPaperPlane />
                  <span>
                    {t('home.authenticated.myBookings.toggle.myRequests', {
                      context,
                    })}
                  </span>
                </HStack>
              ),
            },
            {
              value: 'requestsReceived',
              label: (
                <HStack gap={2}>
                  <FaInbox />
                  <span>
                    {t('home.authenticated.myBookings.toggle.requestsReceived')}
                  </span>
                </HStack>
              ),
            },
          ]}
        />
      </SegmentGroup.Root>

      {bookings.length === 0 ? (
        <VStack gap={4} align={asSection ? 'start' : 'stretch'}>
          <EmphasisText
            textAlign={asSection ? 'start' : 'center'}
            color={emptyTextColor}
          >
            {t('home.authenticated.myBookings.empty')}
          </EmphasisText>
          <PrimaryButton as={Link} link={PoolingRoutes.Search} size="sm">
            <FaSearch />
            {t('home.authenticated.myBookings.emptyCta')}
          </PrimaryButton>
        </VStack>
      ) : (
        <UserBookingsList
          bookings={bookings}
          side={viewMode === BookingScope.AsApplicant ? 'applicant' : 'owner'}
        />
      )}
    </>
  )

  if (asSection) {
    return (
      <SearchHomeSection
        id="home-my-bookings"
        title={title}
        action={{
          to: allBookingsPath,
          label: t('home.search.seeAll'),
          ariaLabel: t('home.authenticated.myBookings.cta', { context }),
        }}
      >
        <VStack gap={4} align="start">
          {body}
        </VStack>
      </SearchHomeSection>
    )
  }

  return (
    <Box textAlign="center" my={{ base: 8, md: 12 }}>
      <VStack gap={6}>
        <H2 fontSize={{ base: '2xl', md: '4xl' }}>
          <EmphasisText color={titleColor}>{title}</EmphasisText>
        </H2>
        {body}
        <PrimaryButton as={Link} link={allBookingsPath}>
          <BsCalendar2Week />
          {t('home.authenticated.myBookings.cta', { context })}
        </PrimaryButton>
      </VStack>
    </Box>
  )
}
