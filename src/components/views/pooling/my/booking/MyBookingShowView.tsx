import { useApolloClient, useMutation, useQuery } from '@apollo/client/react'
import {
  Box,
  Button,
  Container,
  Input,
  InputGroup,
  Spinner,
  Text,
  VStack,
} from '@chakra-ui/react'
import { datePeriodText } from '@utils/datePeriodText'
import { moneyFormat } from '@utils/money'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FieldValues, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FiHome } from 'react-icons/fi'
import { toast } from 'react-toastify'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { useAuth } from '@/auth/useAuth'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import {
  inUserSpace,
  WithUserProps,
} from '@/components/templates/AccountManagement/inUserSpace'
import {
  BreadcrumbCurrentLink,
  BreadcrumbLink,
  BreadcrumbRoot,
} from '@/components/ui/breadcrumb'
import {
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import type { CounterpartData } from '@/components/views/pooling/my/booking/BookingShowCounterpartCard'
import { BookingShowHeaderCard } from '@/components/views/pooling/my/booking/BookingShowHeaderCard/BookingShowHeaderCard'
import type { BookingShowTabId } from '@/components/views/pooling/my/booking/BookingShowTabBar'
import { BookingShowTabBar } from '@/components/views/pooling/my/booking/BookingShowTabBar'
import { useBookingShowTabBadges } from '@/components/views/pooling/my/booking/hooks/useBookingShowTabBadges'
import { BookingShowCalendarTab } from '@/components/views/pooling/my/booking/tabs/BookingShowCalendarTab'
import { BookingShowChecklistsTab } from '@/components/views/pooling/my/booking/tabs/BookingShowChecklistsTab'
import { BookingShowDiscussionTab } from '@/components/views/pooling/my/booking/tabs/BookingShowDiscussionTab'
import { BookingShowDocumentsPriceTab } from '@/components/views/pooling/my/booking/tabs/BookingShowDocumentsPriceTab'
import { BookingShowUnitsOptionsTab } from '@/components/views/pooling/my/booking/tabs/BookingShowUnitsOptionsTab'
import {
  AddMessageDiscussionDocument,
  MyBookingBaseDocument,
  MyBookingCalendarTabDocument,
  MyBookingChecklistsTabDocument,
  MyBookingDocumentsPriceTabDocument,
  MyBookingUnitsOptionsTabDocument,
  UpdatePriceMaterialBookingDocument,
} from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'
import { useContextualPath } from '@/hooks/useContextualPath'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link, useLocation, useParams } from '@/routing'
import { getPreferredMyBookingsListPath } from '@/utils/myBookingsNavigationPreference'

const MyBookingShowViewBase = () => {
  const { t, i18n } = useTranslation()
  const auth = useAuth()
  const params = useParams()
  const location = useLocation()
  const { generateContextualPath } = useContextualPath()
  const client = useApolloClient()
  const { isCircle, isNetwork, contextIri, contextName } = useContext()

  const [activeTab, setActiveTab] = useState<BookingShowTabId>('calendrier')
  const [isEditingPrice, setIsEditingPrice] = useState(false)
  const [newPrice, setNewPrice] = useState<string>('')

  const bookingIdentifier = params.id ?? params.uuid ?? ''
  const bookingIri = generatePath(PoolingRoutes.BookingIRI, {
    id: bookingIdentifier,
  })

  const queryOptions = {
    fetchPolicy: 'cache-and-network' as const,
    nextFetchPolicy: 'cache-first' as const,
  }

  const {
    error,
    data: baseData,
    loading: baseLoading,
  } = useQuery(MyBookingBaseDocument, {
    variables: { id: bookingIri },
    ...queryOptions,
  })

  const { data: calendarData } = useQuery(MyBookingCalendarTabDocument, {
    variables: { id: bookingIri },
    ...queryOptions,
    skip: !bookingIri,
  })

  const { data: unitsData } = useQuery(MyBookingUnitsOptionsTabDocument, {
    variables: { id: bookingIri },
    ...queryOptions,
    skip: !bookingIri,
  })

  const { data: checklistsData } = useQuery(MyBookingChecklistsTabDocument, {
    variables: { id: bookingIri },
    ...queryOptions,
    skip: !bookingIri,
  })

  const { data: documentsData } = useQuery(MyBookingDocumentsPriceTabDocument, {
    variables: { id: bookingIri },
    ...queryOptions,
    skip: !bookingIri,
  })

  const [updatePrice] = useMutation(UpdatePriceMaterialBookingDocument, {
    update() {
      refetchActiveApolloQueries(client)
    },
  })

  const messagesScrollRef = useRef<HTMLDivElement | null>(null)
  const onScrollContainerRef = useCallback((el: HTMLDivElement | null) => {
    messagesScrollRef.current = el
  }, [])

  const [addMessage] = useMutation(AddMessageDiscussionDocument, {
    refetchQueries: ['myBookingDiscussion'],
    awaitRefetchQueries: true,
    onCompleted() {
      requestAnimationFrame(() => {
        const el = messagesScrollRef.current
        if (el) el.scrollTop = el.scrollHeight
      })
    },
  })

  const form = useForm<FieldValues>()
  const onSubmit = useCallback(
    (data: FieldValues) => {
      const messageText = data.message
      // Clear the input immediately so the user can keep typing without waiting
      // for the send + discussion refetch round-trip; restore it if the send
      // fails so nothing is lost.
      form.resetField('message')
      addMessage({ variables: { id: data.id, message: messageText } })
        .then((r) => {
          if (!r.data || r.data?.addMessageDiscussion?.discussion === null) {
            toast.error(t('toasts:discussion.message.send.error'))
            form.setValue('message', messageText)
          }
        })
        .catch(() => {
          // Network/GraphQL failure: restore the text so it isn't lost.
          toast.error(t('toasts:pooling.booking.discussion.sendError'))
          form.setValue('message', messageText)
        })
    },
    [addMessage, form, t]
  )

  const baseBooking = baseData?.materialBooking
  const calendarBooking = calendarData?.materialBooking
  const unitsBooking = unitsData?.materialBooking
  const checklistsBooking = checklistsData?.materialBooking
  const documentsBooking = documentsData?.materialBooking

  const side = auth.user?.id === baseBooking?.user?.id ? 'applicant' : 'owner'
  const isViewingAsMaterialOwner = Boolean(
    isCircle &&
    contextIri &&
    baseBooking?.material?.mainOwnership?.ownerIRI === contextIri
  )
  // Covers user-owned materials where the owner is also the applicant (backend grants $canManage without circle context)
  const isPersonalMaterialOwner = Boolean(
    baseBooking?.material?.mainOwnershipUser?.id &&
    auth.user?.id &&
    baseBooking.material.mainOwnershipUser.id === auth.user.id
  )
  // A network follows the bookings of its communities without lending itself: its managers read
  // them, and the API grants them no owner action.
  const isOwner =
    (side === 'owner' && !isNetwork) ||
    isViewingAsMaterialOwner ||
    isPersonalMaterialOwner

  const contextOwnerIri = isCircle ? contextIri : null

  const counterpart = useMemo((): CounterpartData | null => {
    if (!baseBooking) return null
    if (isOwner) {
      // Owner sees the borrower
      const borrowerCircle = baseBooking.circle
      const borrowerUser = baseBooking.user
      if (borrowerCircle) {
        return {
          type: 'circle',
          data: borrowerCircle,
          roleLabel: t('pooling.booking.show.parties.borrower_community'),
        }
      }
      if (borrowerUser) {
        return {
          type: 'user',
          data: borrowerUser,
          roleLabel: t('pooling.booking.show.parties.borrower', {
            context: borrowerUser.gender ?? undefined,
          }),
        }
      }
      return null
    }
    // Borrower sees the lender
    const ownerCircle = baseBooking.material?.mainOwnershipCircle
    const ownerUser =
      baseBooking.material?.mainOwner ?? baseBooking.material?.mainOwnershipUser
    if (ownerCircle) {
      return {
        type: 'circle',
        data: ownerCircle,
        roleLabel: t('pooling.booking.show.parties.lender_community'),
      }
    }
    if (ownerUser) {
      return {
        type: 'user',
        data: ownerUser,
        roleLabel: t('pooling.booking.show.parties.lender', {
          context: (ownerUser as any).gender ?? undefined,
        }),
      }
    }
    return null
  }, [baseBooking, isOwner, t])

  const counterpartName = useMemo(() => {
    if (!baseBooking) return ''
    if (isOwner) {
      return (
        baseBooking.circle?.name ??
        baseBooking.user?.fullname ??
        baseBooking.user?.firstname ??
        '—'
      )
    }
    const circle = baseBooking.material?.mainOwnershipCircle
    const owner = baseBooking.material?.mainOwner
    return circle?.name ?? owner?.fullname ?? owner?.firstname ?? '—'
  }, [baseBooking, isOwner])

  const totalPriceInEuros = useMemo(() => {
    if (!baseBooking?.price) return 0
    return baseBooking.price / 100
  }, [baseBooking?.price])

  const isFree = totalPriceInEuros === 0

  const hasDiscount = Boolean(baseBooking?.counterProposalPreviousPriceInEuros)

  // A better price lowers the price: nothing to lower on a free booking.
  const canProposeNewPrice = Boolean(
    isOwner &&
    baseBooking?.id &&
    !isFree &&
    (baseBooking?.status === 'pending' ||
      baseBooking?.status === 'counter_proposal') &&
    (Array.isArray(baseBooking?.statusTransitionAvailables)
      ? baseBooking.statusTransitionAvailables.includes('counter_proposal')
      : false)
  )

  const handleEditPrice = useCallback(
    (e?: React.MouseEvent) => {
      e?.preventDefault()
      e?.stopPropagation()
      setNewPrice(totalPriceInEuros.toString())
      setIsEditingPrice(true)
    },
    [totalPriceInEuros]
  )

  const handleCancelEditPrice = useCallback((e?: React.MouseEvent) => {
    e?.preventDefault()
    e?.stopPropagation()
    setIsEditingPrice(false)
    setNewPrice('')
  }, [])

  const handleSubmitPrice = useCallback(
    async (e?: React.MouseEvent) => {
      e?.preventDefault()
      e?.stopPropagation()
      if (!baseBooking?.id || !newPrice) return
      const priceInEurosValue = parseFloat(newPrice)
      if (isNaN(priceInEurosValue) || priceInEurosValue < 0) {
        toast.error(t('toasts:pooling.booking.updatePrice.invalidPrice'))
        return
      }
      if (priceInEurosValue > totalPriceInEuros) {
        toast.error(t('toasts:pooling.booking.updatePrice.priceTooHigh'))
        return
      }
      try {
        const result = await updatePrice({
          variables: {
            input: { id: baseBooking.id, priceInEuros: priceInEurosValue },
          },
        })
        if (result.data?.updatePriceMaterialBooking?.materialBooking) {
          toast.success(t('toasts:pooling.booking.updatePrice.success'))
          setIsEditingPrice(false)
          setNewPrice('')
        } else {
          toast.error(t('toasts:pooling.booking.updatePrice.error'))
        }
      } catch {
        toast.error(t('toasts:pooling.booking.updatePrice.error'))
      }
    },
    [baseBooking?.id, newPrice, updatePrice, t, totalPriceInEuros]
  )

  const { checklistsBadge, documentsBadge } = useBookingShowTabBadges(
    checklistsBooking,
    documentsBooking
  )

  const optionsBadge = baseBooking?.variantLines?.edges?.length || null

  const hasChecklists =
    !checklistsBooking ||
    (checklistsBooking.returnChecklistItems?.edges?.length ?? 0) > 0

  useEffect(() => {
    if (!hasChecklists && activeTab === 'checklists') {
      setActiveTab('calendrier')
    }
  }, [hasChecklists, activeTab])

  const datePeriod = baseBooking
    ? datePeriodText(
        baseBooking.startDate,
        baseBooking.endDate,
        t,
        i18n.language
      )
    : ''

  const contextSlug = params.slug
  const isCommunityPath = location.pathname.startsWith('/c/')
  const isNetworkPath = location.pathname.startsWith('/n/')
  const bookingListPath = getPreferredMyBookingsListPath({
    pathname: location.pathname,
    slug: contextSlug,
  })
  const contextDashboardPath = generateContextualPath('dashboard')
  const contextEntityName = contextName ?? baseBooking?.circle?.name

  if (error) return <>{t('global:error')}</>
  if (baseLoading && !baseBooking) return <FullScreenLoader />
  if (!baseBooking || !baseBooking.material) return <FullScreenLoader />

  const materialThumbnailUrl =
    baseBooking.material.images?.edges?.[0]?.node?.contentUrl ?? null

  return (
    <>
      <Meta
        title={t('pooling.booking.show.meta.title', {
          booking: baseBooking,
          datePeriod,
        })}
      />

      <Container>
        <BreadcrumbRoot py={2} color="brand.600">
          <BreadcrumbLink asChild>
            <Link to="/">
              <FiHome />
            </Link>
          </BreadcrumbLink>
          {contextDashboardPath && contextEntityName ? (
            <BreadcrumbLink asChild>
              <Link to={contextDashboardPath}>{contextEntityName}</Link>
            </BreadcrumbLink>
          ) : null}
          <BreadcrumbLink asChild>
            <Link to={bookingListPath}>
              {t(
                isCommunityPath
                  ? 'menu.my.bookings_circle'
                  : isNetworkPath
                    ? 'menu.my.bookings_network'
                    : 'menu.my.bookings'
              )}
            </Link>
          </BreadcrumbLink>
          <BreadcrumbCurrentLink>
            {t('menu.my.booking', {
              booking: baseBooking,
              datePeriod,
              user: baseBooking.user,
            })}
          </BreadcrumbCurrentLink>
        </BreadcrumbRoot>
      </Container>

      <Container pb={20}>
        <BookingShowHeaderCard
          booking={baseBooking}
          isOwner={isOwner}
          side={side}
          counterpartName={counterpartName}
          totalPriceInEuros={totalPriceInEuros}
          hasDiscount={hasDiscount}
          canProposeNewPrice={canProposeNewPrice}
          onEditPrice={handleEditPrice}
          locale={i18n.language}
          contextOwnerIri={contextOwnerIri}
        />

        <BookingShowTabBar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          badges={{ optionsBadge, checklistsBadge, documentsBadge }}
          showChecklists={hasChecklists}
        />

        <Box pb={4}>
          {activeTab === 'calendrier' &&
            (calendarBooking ? (
              <BookingShowCalendarTab
                booking={calendarBooking}
                bookingStatus={baseBooking.status}
                bookingIri={bookingIri}
                locale={i18n.language}
                isOwner={isOwner}
              />
            ) : (
              <Box py={12} textAlign="center">
                <Spinner />
              </Box>
            ))}

          {activeTab === 'options' &&
            (unitsBooking ? (
              <BookingShowUnitsOptionsTab
                booking={unitsBooking}
                startDate={baseBooking.startDate}
                endDate={baseBooking.endDate}
                materialThumbnailUrl={materialThumbnailUrl}
                bookingIri={bookingIri}
                isOwner={isOwner}
                borrowerName={counterpartName}
              />
            ) : (
              <Box py={12} textAlign="center">
                <Spinner />
              </Box>
            ))}

          {activeTab === 'checklists' &&
            (checklistsBooking ? (
              <BookingShowChecklistsTab
                booking={checklistsBooking}
                isOwner={isOwner}
              />
            ) : (
              <Box py={12} textAlign="center">
                <Spinner />
              </Box>
            ))}

          {activeTab === 'documents-prix' &&
            (documentsBooking ? (
              <BookingShowDocumentsPriceTab
                booking={documentsBooking}
                bookingStatus={baseBooking.status}
                requestedQuantity={baseBooking.requestedQuantity}
                bookingIri={bookingIri}
                isOwner={isOwner}
                isFree={isFree}
                canProposeNewPrice={canProposeNewPrice}
                onEditPrice={handleEditPrice}
                // Nos Communs (chantier 6) : un don ou une vente, sans tarif de prêt.
                listingType={baseBooking.material?.listingType}
                labelBooking={baseBooking}
                counterpartName={counterpartName}
                locale={i18n.language}
              />
            ) : (
              <Box py={12} textAlign="center">
                <Spinner />
              </Box>
            ))}

          {activeTab === 'discussion' && counterpart && (
            <BookingShowDiscussionTab
              bookingIri={bookingIri}
              isCircle={isCircle}
              discussionId={baseBooking.discussion?.id}
              counterpart={counterpart}
              form={form}
              onSubmit={onSubmit}
              onScrollContainerRef={onScrollContainerRef}
            />
          )}
        </Box>
      </Container>

      <DialogRoot
        open={isEditingPrice}
        onOpenChange={(details) => {
          if (!details.open) handleCancelEditPrice()
        }}
        placement="center"
      >
        <DialogContent maxW="500px">
          <DialogHeader>
            {t('pooling.booking.counterProposal.proposeNewPrice')}
          </DialogHeader>
          <DialogBody>
            <VStack align="stretch" gap={4}>
              <Text
                fontSize="sm"
                color="gray.600"
                _dark={{ color: 'gray.400' }}
              >
                {t('pooling.booking.counterProposal.description', {
                  currentPrice: moneyFormat(totalPriceInEuros, i18n.language),
                })}
              </Text>
              <Box>
                <Text fontSize="sm" fontWeight="medium" mb={2}>
                  {t('pooling.booking.counterProposal.newPrice')}
                </Text>
                <InputGroup>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max={totalPriceInEuros}
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    placeholder={t(
                      'pooling.booking.counterProposal.pricePlaceholder'
                    )}
                    autoFocus
                  />
                </InputGroup>
                {newPrice && parseFloat(newPrice) > totalPriceInEuros && (
                  <Text fontSize="xs" color="red.500" mt={1}>
                    {t('pooling.booking.counterProposal.priceTooHigh')}
                  </Text>
                )}
              </Box>
            </VStack>
          </DialogBody>
          <DialogFooter>
            <Button onClick={handleCancelEditPrice} variant="outline">
              {t('global:cancel')}
            </Button>
            <Button onClick={handleSubmitPrice} colorPalette="brand" ml={3}>
              {t('global:save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </>
  )
}

export const MyBookingShowPage = MyBookingShowViewBase

export const MyBookingShowView = inUserSpace((_props: WithUserProps) => (
  <MyBookingShowViewBase />
))
