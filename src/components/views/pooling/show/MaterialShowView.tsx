import 'react-medium-image-zoom/dist/styles.css'

import { NetworkStatus } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import {
  Box,
  BreadcrumbLink,
  Container,
  Flex,
  GridItem,
  Heading,
  HStack,
  Image,
  SimpleGrid,
  Text,
  VStack,
} from '@chakra-ui/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FiHome } from 'react-icons/fi'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { EmphasisText } from '@/components/atoms/Text/EmphasisText'
import { PriceGrid } from '@/components/molecules/Booking/PriceGrid'
import { MaterialOwnerCard } from '@/components/molecules/Cards/MaterialCard/MaterialOwnerCard'
import { AvailabilityPlanning } from '@/components/molecules/Form/Pooling/Material/Booking/AvailabilityPlanning'
import { InsuranceCertificateBanner } from '@/components/molecules/Material/InsuranceCertificateBanner/InsuranceCertificateBanner'
import { InsuranceRequiredBookingDialog } from '@/components/molecules/Material/InsuranceRequiredBookingDialog'
import { MaterialAttachmentsSection } from '@/components/molecules/Material/MaterialAttachmentsSection'
import { MaterialSharedCommunities } from '@/components/molecules/Material/MaterialSharedCommunities'
import { Pictures } from '@/components/molecules/Material/Pictures'
import {
  BreadcrumbCurrentLink,
  BreadcrumbRoot,
} from '@/components/ui/breadcrumb'
import { useColorModeValue } from '@/components/ui/color-mode'
import { EmptyState } from '@/components/ui/empty-state'
import { Tag } from '@/components/ui/tag'
import { MaterialCharacteristics } from '@/components/views/pooling/show/MaterialCharacteristics'
import { MaterialContextualButton } from '@/components/views/pooling/show/MaterialContextualButton'
import { MaterialPausedOwnerBanner } from '@/components/views/pooling/show/MaterialPausedOwnerBanner'
import { MaterialRelatedBookingsSection } from '@/components/views/pooling/show/MaterialRelatedBookingsSection'
import {
  isRefusedOrMissing,
  MaterialRestrictedState,
} from '@/components/views/pooling/show/MaterialRestrictedState'
import { VariantComposerCard } from '@/components/views/pooling/show/variants/composer/VariantComposerCard'
import { useMaterialVariantSelection } from '@/components/views/pooling/show/variants/useMaterialVariantSelection'
import { BookingContext } from '@/contexts/BookingContext'
import {
  ShowMaterial__MaterialBookingFragment,
  ShowMaterial_MainOwnerCircleDocument,
  type ShowMaterial_MainOwnerCircleQuery,
  ShowMaterialDocument,
} from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'
import { useLinkify } from '@/hooks/useLinkify'
import { useTracking } from '@/hooks/useTracking'
import {
  type DemandeEnvoyee,
  DemandeEnvoyeeDialog,
} from '@/nosCommuns/DemandeEnvoyeeDialog'
import { ListingNotice } from '@/nosCommuns/ListingNotice'
import { isGiftOrSale } from '@/nosCommuns/listingType'
import { MaterialShowcaseView } from '@/nosCommuns/MaterialShowcaseView'
import { STATUTS_FICHE_OBJET } from '@/nosCommuns/statutsFicheObjet'
import { PoolingRoutes, UserRoutes } from '@/routes/_hooks/routes.enum'
import {
  generatePath,
  Link,
  useLocation,
  useNavigate,
  useParams,
} from '@/routing'
import { useBookingStore } from '@/stores/booking/bookingStore'
import i18n from '@/translations'
import {
  actsAsMaterialOwner,
  getActiveBorrowerInsuranceDocument,
  getInsuranceUploadPath,
} from '@/utils/activeBorrowerInsurance'
import { mergeShowMaterialBookingForBookingCard } from '@/utils/booking/mergeShowMaterialBookingForBookingCard'
import { buildBookingRequestSuccessSubtitle } from '@/utils/booking/showBookingSuccessToast'
import {
  getMaterialThumbnailContainerProps,
  getMaterialThumbnailImageFitProps,
  IMAGE_PLACEHOLDER_SRC,
  useImagePlaceholderBackdropGradient,
} from '@/utils/image'
import { isInsuranceCertificateValid } from '@/utils/insuranceCertificate'

import { BookingDeepLinkLauncher } from './deepLink/BookingDeepLinkLauncher'
import { useBookingDeepLink } from './deepLink/useBookingDeepLink'
import { HiddenAccessoriesOwnerBanner } from './HiddenAccessoriesOwnerBanner'
import { MaterialBookCta } from './MaterialBookCta'
import { useMaterialAvailablePeriods } from './useMaterialAvailablePeriods'
import { useReturnToSearch } from './useReturnToSearch'
const MaterialDescription = ({ description }: { description: string }) => {
  return <Box whiteSpace="pre-line">{useLinkify(description)}</Box>
}

export const MaterialShowView = () => {
  const { t } = useTranslation()
  const [step, setStep] = useState<'initial' | 'choosePeriod' | 'pending'>(
    'initial'
  )
  const [booking, setBooking] = useState<
    ShowMaterial__MaterialBookingFragment | undefined
  >()
  const [insuranceRequiredDialogOpen, setInsuranceRequiredDialogOpen] =
    useState(false)
  const [demandeEnvoyee, setDemandeEnvoyee] = useState<
    DemandeEnvoyee | undefined
  >()
  const params = useParams()
  const deepLink = useBookingDeepLink()
  // The period step was opened by the link of the search's preview: its "Retour" goes back
  // to that preview rather than to this page (COM-285).
  const [stepFromLink, setStepFromLink] = useState(false)
  const returnToSearch = useReturnToSearch(params.slug)
  const auth = useAuth()
  const { contextIri, isCircle, isUser } = useContext()

  const insuranceUploadPath = useMemo(
    () => getInsuranceUploadPath(auth.user, contextIri, isCircle),
    [auth.user, contextIri, isCircle]
  )

  const borrowerInsuranceDoc = useMemo(
    () => getActiveBorrowerInsuranceDocument(auth.user, contextIri, isCircle),
    [auth.user, contextIri, isCircle]
  )

  const cardBgColor = useColorModeValue('gray.50', 'gray.800')
  const emphasisColor = useColorModeValue('pink.400', 'brand.400')
  const picturesEmptyBackdrop = useImagePlaceholderBackdropGradient()
  const { captureEvent } = useTracking()
  const setPendingRecurringLabel = useBookingStore(
    (s) => s.setPendingRecurringLabel
  )
  const { data, error, networkStatus } = useQuery(ShowMaterialDocument, {
    variables: {
      id: generatePath(PoolingRoutes.IRI, { slug: params.slug! }),
      statuses: STATUTS_FICHE_OBJET,
    },
    // Nos Communs (chantier 5 du lot 1) : garder la version publique d'un objet « en
    // vitrine » même si un champ réservé à ses membres est refusé au passage.
    errorPolicy: 'all',
    notifyOnNetworkStatusChange: true,
  })

  const material = data?.material

  // Variants (COM-247): the composition of the request, picked in the composer of the period step.
  const variants = useMaterialVariantSelection(material, {
    withDates: step === 'choosePeriod',
  })
  const variantComposer = variants.hasVariants ? (
    <VariantComposerCard
      variants={variants}
      materialName={material?.name}
      imageEdges={material?.images?.edges}
    />
  ) : null

  const awaitingFirstMaterial =
    !material &&
    (networkStatus === NetworkStatus.loading ||
      networkStatus === NetworkStatus.setVariables)

  const runBorrowFlowOrShowInsuranceDialog = useCallback(
    (onAllowed: () => void) => {
      // The insurance protects the owner from borrowers: booking as the owner owes no
      // certificate, booking in another community's context does (the API's rule, so the
      // refusal comes here rather than when the request is sent).
      const bookingAsOwner = actsAsMaterialOwner(
        material?.mainOwnership?.ownerIRI,
        contextIri,
        isCircle,
        auth.user?.id
      )
      if (
        material?.requireValidInsurance &&
        !bookingAsOwner &&
        !isInsuranceCertificateValid(borrowerInsuranceDoc)
      ) {
        setInsuranceRequiredDialogOpen(true)
        return
      }
      onAllowed()
    },
    [
      material?.requireValidInsurance,
      material?.mainOwnership?.ownerIRI,
      contextIri,
      isCircle,
      auth.user?.id,
      borrowerInsuranceDoc,
    ]
  )

  // The page's own "Réserver": the period step, opened by the user rather than by a link.
  const startBooking = useCallback(() => {
    runBorrowFlowOrShowInsuranceDialog(() => {
      captureEvent('booking_started', {
        material_id: material?.id,
        material_name: material?.name,
        material_slug: material?.slug,
        material_status: material?.status,
      })
      setBooking(undefined)
      setStepFromLink(false)
      setStep('choosePeriod')
    })
  }, [runBorrowFlowOrShowInsuranceDialog, captureEvent, material])

  // Nos Communs (audit d'affichage) : sur téléphone, le calendrier s'ouvrait plus haut dans la
  // page sans y aller ; on croyait que « Réserver » ne faisait rien. On y fait défiler.
  const choosePeriodRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (step !== 'choosePeriod') return
    const id = window.requestAnimationFrame(() => {
      choosePeriodRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    })
    return () => window.cancelAnimationFrame(id)
  }, [step])

  const mainOwnershipIRI = material?.mainOwnership?.ownerIRI
  const isCircleIRI = mainOwnershipIRI?.startsWith('/circles/')
  const circleId = isCircleIRI ? mainOwnershipIRI : null

  const { data: circleData } = useQuery<ShowMaterial_MainOwnerCircleQuery>(
    ShowMaterial_MainOwnerCircleDocument,
    {
      variables: {
        id: circleId || '',
      },
      skip: !circleId,
      // First load: network if cache miss; further automatic runs: cache-only only (breaks refetch loop with authUser).
      fetchPolicy: 'cache-first',
      nextFetchPolicy: 'cache-only',
      notifyOnNetworkStatusChange: false,
    }
  )

  const mainOwnershipCircle = circleData?.circle

  const circleNetworks = useMemo(
    () =>
      mainOwnershipCircle?.networks?.edges
        ?.map((e) => e?.node)
        .filter((n): n is NonNullable<typeof n> => Boolean(n?.id)) ?? undefined,
    [mainOwnershipCircle]
  )

  const activeInstancesCount = useMemo(() => {
    if (!material?.instanceManagementEnabled) return null
    // Use totalCount: the query already filters by status_list ["active", "available"]
    const totalCount = material.instances?.totalCount ?? 0
    if (totalCount > 0) return totalCount
    const eligibleStatuses = ['available', 'active']
    const fromFilter =
      material.instances?.edges?.filter((e) =>
        eligibleStatuses.includes(e?.node?.status ?? '')
      ).length ?? 0
    return fromFilter > 0 ? fromFilter : null
  }, [material?.instanceManagementEnabled, material?.instances])

  const { pathname } = useLocation()
  const navigate = useNavigate()
  const bookingSuccessToastIdRef = useRef<string | null>(null)

  const requireLogin = () => {
    captureEvent('booking_login_required', {
      material_id: material?.id,
      material_name: material?.name,
      material_slug: material?.slug,
      material_status: material?.status,
      redirect_from: pathname,
    })
    toast(t('global:please.login'))
    navigate(UserRoutes.Login, { state: { from: pathname } })
  }

  useEffect(() => {
    if (!booking?.id || !material) return
    if (
      booking.status !== 'pending' &&
      booking.status !== 'counter_proposal' &&
      booking.status !== 'confirmed'
    ) {
      return
    }
    const ownerIri = material.mainOwnership?.ownerIRI
    const isCircleOwnerEarly = Boolean(ownerIri?.startsWith('/circles/'))
    if (isCircleOwnerEarly && circleId && !mainOwnershipCircle?.name) {
      return
    }
    if (bookingSuccessToastIdRef.current === booking.id) return
    bookingSuccessToastIdRef.current = booking.id

    const mainOwnerName = isCircleOwnerEarly
      ? mainOwnershipCircle?.name || material.mainOwner?.firstname || ''
      : material.mainOwner?.firstname || ''

    // Booked directly by someone managing the material: confirmed at once, nobody to wait for.
    const isConfirmed = booking.status === 'confirmed'
    const memberName =
      booking.user?.id && booking.user.id !== auth.user?.id
        ? booking.user.firstname || booking.user.fullname || ''
        : ''

    const subtitle = isConfirmed
      ? memberName
        ? i18n.t(
            'pooling.show.booking.validate.success.confirmed.bodyForMember',
            {
              borrowerName: memberName,
            }
          )
        : i18n.t('pooling.show.booking.validate.success.confirmed.body')
      : isCircleOwnerEarly
        ? i18n.t('pooling.show.booking.validate.success.body_circle', {
            mainOwnerName,
          })
        : buildBookingRequestSuccessSubtitle(
            mainOwnerName,
            material.mainOwner?.gender
          )

    const recurringLabel =
      useBookingStore.getState().pendingRecurringLabel || undefined
    setPendingRecurringLabel(null)

    // Nos Communs : fenêtre « Demande envoyée » qui reste ouverte (au lieu d'un
    // bandeau de quelques secondes), voir src/nosCommuns/DemandeEnvoyeeDialog.tsx.
    setDemandeEnvoyee({
      booking: mergeShowMaterialBookingForBookingCard(
        booking,
        material,
        mainOwnershipCircle
      ),
      titre: isConfirmed
        ? i18n.t('pooling.show.booking.validate.success.confirmed.title')
        : i18n.t('pooling.show.booking.validate.success.title'),
      texte: subtitle,
      confirmee: isConfirmed,
      datePeriodOverride: recurringLabel,
    })

    setBooking(undefined)
    setStep('initial')
  }, [booking, material, mainOwnershipCircle, circleId, auth.user?.id])

  // Parse available periods from userPricingPeriods for the price grid
  const availablePeriods = useMaterialAvailablePeriods(
    material?.userPricingPeriods
  )

  // Early returns after all hooks
  if (awaitingFirstMaterial) return <FullScreenLoader />
  // Nos Communs (chantier 5 du lot 1) : un objet « en vitrine », vu de l'extérieur de ses
  // communautés : l'API n'en donne que la version publique, sans réservation possible. Testé
  // avant les erreurs : un champ réservé aux membres peut en renvoyer une sans que l'objet manque.
  if (material?.showcaseView)
    return <MaterialShowcaseView material={material} />
  // Nos Communs patch: refused (not in its communities) or gone, the same page for both.
  // Any other failure (network, server) keeps its own message.
  if (error && !isRefusedOrMissing(error)) return <Box>{error.message}</Box>
  if (!material) return <MaterialRestrictedState />

  const canEdit =
    material?.mainOwnership?.ownerIRI === auth.user?.id ||
    material?.ownerships?.some(
      (ownership) => ownership.ownerIRI === auth.user?.id
    )

  // Check if we're in circle context and if the context is the mainOwner
  const isCircleContextAsMainOwner =
    isCircle && contextIri && material?.mainOwnership?.ownerIRI === contextIri

  // Check if we're in circle context and the circle is a co-owner (not the main owner)
  const isCircleContextAsCoOwner =
    isCircle &&
    contextIri != null &&
    !isCircleContextAsMainOwner &&
    Boolean(material?.ownerships?.some((o) => o.ownerIRI === contextIri))

  // Determine which actions to show based on context
  // In user context: show "edit" if user owns the material, otherwise show "borrow" if available
  // In circle context (as mainOwner): show only "edit" if available
  // In circle context (not mainOwner): show "borrow" if available (like a user)
  const showBorrowButton =
    (!isCircleContextAsMainOwner &&
      !canEdit &&
      material?.userActionAvailables?.includes('borrow')) ||
    (isUser && !canEdit && material?.userActionAvailables?.includes('borrow'))
  const showEditButton =
    (isCircleContextAsMainOwner &&
      material?.userActionAvailables?.includes('edit')) ||
    (isUser && canEdit && material?.userActionAvailables?.includes('edit'))

  const showPausedOwnerBanner = material?.status === 'paused' && showEditButton

  // Only to someone who can act on it: the API answers this for owners and co-owners, and zero
  // for everyone else, so the banner cannot appear to a visitor even by accident.
  const hiddenAccessories = material?.hiddenAccessoryCount ?? 0

  const borrowableCircleContexts =
    (material?.borrowableCircleContexts as
      Array<{ iri: string; slug: string; name: string }> | undefined) ?? []

  // Show the context switcher when borrow is blocked by scope but another context would allow it
  const showBorrowContextSwitcher =
    !showBorrowButton &&
    !showEditButton &&
    material?.userActionAvailables !== undefined &&
    (borrowableCircleContexts.length > 0 || !isUser)

  const bookRights = {
    canEdit: Boolean(showEditButton),
    canBorrow: Boolean(showBorrowButton),
    asCoOwner: isCircleContextAsCoOwner,
    canSwitchContext: Boolean(showBorrowContextSwitcher),
  }

  return (
    (material && (
      <BookingContext.Provider value={{ booking, setBooking }}>
        <Meta title={`${material.name} ${material.brand} ${material.model}`} />

        <Container maxW="7xl" minW="300px">
          <BreadcrumbRoot py={2} color="brand.600">
            <BreadcrumbLink asChild>
              <Link to="/">
                <FiHome />
              </Link>
            </BreadcrumbLink>
            <BreadcrumbLink asChild>
              <Link to="/pooling">{t('menu.pooling')}</Link>
            </BreadcrumbLink>
            <BreadcrumbCurrentLink>{material.name}</BreadcrumbCurrentLink>
          </BreadcrumbRoot>

          {showEditButton && hiddenAccessories > 0 && material ? (
            <HiddenAccessoriesOwnerBanner
              count={hiddenAccessories}
              // The edit screen lives under a community, and the owner IRI already carries its
              // slug — `/circles/<slug>`. A material owned by a person has no such screen, so
              // the banner explains and offers no button rather than one that leads nowhere.
              communitySlug={
                material.mainOwnership?.ownerIRI?.startsWith('/circles/')
                  ? material.mainOwnership.ownerIRI.slice('/circles/'.length)
                  : undefined
              }
              materialSlug={material.slug}
            />
          ) : null}

          <BookingDeepLinkLauncher
            deepLink={deepLink}
            materialId={material.id}
            canBook={!!auth.user && Boolean(showBorrowButton || showEditButton)}
            onOpenBooking={() =>
              runBorrowFlowOrShowInsuranceDialog(() => {
                setBooking(undefined)
                setStepFromLink(true)
                setStep('choosePeriod')
              })
            }
          />

          {showPausedOwnerBanner && (
            <MaterialPausedOwnerBanner
              material={{ id: material.id, slug: material.slug }}
              refetchShowMaterialVariables={{
                id: generatePath(PoolingRoutes.IRI, { slug: params.slug! }),
                statuses: STATUTS_FICHE_OBJET,
              }}
            />
          )}

          <Flex direction="column">
            <SimpleGrid
              display={{
                base: 'block',
                md: 'grid',
              }}
              order={{ base: 2, md: 1 }}
              columns={{ base: 1, md: 5 }}
              gap={{ base: 8, md: 10 }}
              pt={{ base: 9, md: 15 }}
            >
              {/* Left column: Images + Owner - Hidden when booking */}
              <GridItem
                rowSpan={{ base: 1, md: 2 }}
                colSpan={{ base: 1, md: 3 }}
                display={step === 'choosePeriod' ? 'none' : 'inherit'}
              >
                {(material.images?.edges?.length &&
                  material.images?.edges?.length > 0 && (
                    <Pictures
                      material={{ name: material.name ?? '' }}
                      imageConnection={variants.images ?? material.images}
                    />
                  )) || (
                  <Box bg={cardBgColor}>
                    <EmptyState
                      icon={
                        <Box
                          maxH={{ base: '120px', md: '160px' }}
                          w="full"
                          maxW="240px"
                          mx="auto"
                          rounded="xl"
                          overflow="hidden"
                          {...getMaterialThumbnailContainerProps(
                            IMAGE_PLACEHOLDER_SRC,
                            picturesEmptyBackdrop
                          )}
                        >
                          <Image
                            src={IMAGE_PLACEHOLDER_SRC}
                            alt=""
                            aria-hidden
                            w="full"
                            h="full"
                            maxH={{ base: '120px', md: '160px' }}
                            {...getMaterialThumbnailImageFitProps(
                              IMAGE_PLACEHOLDER_SRC
                            )}
                          />
                        </Box>
                      }
                      title={t('pooling.show.pictures.emptyState.title')}
                      textAlign={'center'}
                    >
                      <EmphasisText color={emphasisColor}>
                        {t('pooling.show.pictures.emptyState.description', {
                          context: canEdit ? 'owner' : 'user',
                          userName: material.mainOwner?.firstname,
                        })}
                      </EmphasisText>
                    </EmptyState>
                  </Box>
                )}
              </GridItem>

              {/* Right column: Owner card + Actions OR Full-width Booking flow */}
              <GridItem
                rowSpan={2}
                colSpan={step === 'choosePeriod' ? { base: 1, md: 5 } : 2}
              >
                {step === 'choosePeriod' && (
                  <Flex
                    ref={choosePeriodRef}
                    height="100%"
                    direction="column"
                    gap={6}
                    scrollMarginTop="96px"
                  >
                    <AvailabilityPlanning
                      material={material!}
                      onBack={() =>
                        stepFromLink && returnToSearch.enabled
                          ? returnToSearch.goBack()
                          : setStep('initial')
                      }
                      setStep={setStep}
                      circleId={isCircle ? contextIri : null}
                      isOwner={showEditButton}
                      variantLines={
                        variants.hasVariants
                          ? variants.committedLines
                          : undefined
                      }
                      variantLinesPending={
                        variants.hasVariants && variants.pending
                      }
                      variantComposer={variantComposer}
                      initialSelection={deepLink.selection}
                    />
                  </Flex>
                )}
                {(step === 'initial' || step === 'pending') && (
                  <VStack
                    display={{
                      base: 'none',
                      md: 'block',
                    }}
                  >
                    <Box w="100%">
                      {material.mainOwnership?.ownerIRI && (
                        <MaterialOwnerCard
                          mainOwnerId={material.mainOwnership.ownerIRI}
                          networks={isCircleIRI ? circleNetworks : undefined}
                        />
                      )}
                    </Box>
                    <Flex width="100%" my={5} gap={5}>
                      <MaterialBookCta
                        material={material}
                        rights={bookRights}
                        borrowableCircleContexts={borrowableCircleContexts}
                        onBook={startBooking}
                        onLoginRequired={requireLogin}
                        withFork
                      />
                    </Flex>
                    {/* Nos Communs (chantier 6) : don ou vente. */}
                    <ListingNotice
                      material={material}
                      isOwner={showEditButton}
                    />
                  </VStack>
                )}
              </GridItem>
            </SimpleGrid>

            {step !== 'choosePeriod' && (
              <>
                <HStack
                  order={{ base: 1, md: 1 }}
                  mt="40px"
                  align="baseline"
                  gap={2}
                  flexWrap="wrap"
                >
                  <Heading
                    lineHeight={1.1}
                    fontWeight={600}
                    fontSize={{
                      base: 'xl',
                      sm: '2xl',
                      lg: '2xl',
                    }}
                    as="h1"
                  >
                    {material.name}
                  </Heading>
                  {activeInstancesCount != null && (
                    <Tag size="md" colorPalette="gray">
                      {material.stockOnlyMode
                        ? t('pooling.show.stockCount', {
                            count: activeInstancesCount,
                          })
                        : t('pooling.show.instancesCount', {
                            count: activeInstancesCount,
                          })}
                    </Tag>
                  )}
                </HStack>
                <Flex
                  order={{ base: 3, md: 1 }}
                  direction={{ base: 'column', lg: 'row' }}
                  gap={6}
                  mt={5}
                  mb={85}
                >
                  {/* Left column: Description (3/4 width) */}
                  <Box flex={{ base: 1, lg: 3 }} whiteSpace="pre-line">
                    <strong>
                      {material.brand} {material.model}
                    </strong>
                    <br />
                    {material.description && (
                      <MaterialDescription description={material.description} />
                    )}
                    <MaterialCharacteristics
                      reference={material.reference}
                      customFields={material.customFields}
                      axes={variants.axes}
                    />
                    <MaterialAttachmentsSection
                      attachments={material.attachments}
                    />
                    <MaterialRelatedBookingsSection
                      bookings={
                        material.bookings?.edges
                          ?.map((e) => e?.node)
                          .filter(
                            (n): n is NonNullable<typeof n> => n != null
                          ) ?? []
                      }
                      currentUserId={auth.user?.id}
                      contextIri={contextIri}
                      isCircle={isCircle}
                      isOwner={showEditButton}
                    />
                    {mainOwnershipCircle && (
                      <Box mt={4}>
                        <InsuranceCertificateBanner
                          insuranceCertificate={
                            mainOwnershipCircle.insuranceCertificateDocument
                          }
                        />
                      </Box>
                    )}
                  </Box>
                  {/* Right column: Price grid and shared communities (1/4 width) */}
                  <Box
                    flex={{ base: 1, lg: 1 }}
                    minW={{ base: '100%', lg: '300px' }}
                  >
                    <VStack align="stretch" gap={4}>
                      {/* Nos Communs (chantier 6) : un don ou une vente n'a pas de tarif de prêt. */}
                      {!isGiftOrSale(material.listingType) && (
                        <PriceGrid
                          availablePeriods={availablePeriods}
                          showOnlyEnabled
                        />
                      )}
                      {material.pricings ? (
                        <MaterialSharedCommunities
                          pricings={material.pricings}
                        />
                      ) : null}
                    </VStack>
                  </Box>
                </Flex>
              </>
            )}

            <Box
              order={{ base: 5, md: 1 }}
              display={{
                base: 'block',
                md: 'none',
              }}
            >
              <VStack>
                <Box width="100%">
                  <MaterialBookCta
                    material={material}
                    rights={bookRights}
                    borrowableCircleContexts={borrowableCircleContexts}
                    onBook={startBooking}
                    onLoginRequired={requireLogin}
                  />
                </Box>
                {/* Nos Communs (chantier 6) : don ou vente. */}
                <ListingNotice
                  material={material}
                  isOwner={showEditButton}
                  testIdSuffix="-mobile"
                />
                {material.mainOwnership?.ownerIRI && (
                  <MaterialOwnerCard
                    mainOwnerId={material.mainOwnership.ownerIRI}
                    borderRadius={
                      step === 'choosePeriod' ? '0 0 10px 10px' : undefined
                    }
                    networks={isCircleIRI ? circleNetworks : undefined}
                  />
                )}
              </VStack>
            </Box>
          </Flex>
        </Container>
        <InsuranceRequiredBookingDialog
          open={insuranceRequiredDialogOpen}
          onOpenChange={setInsuranceRequiredDialogOpen}
          uploadPath={insuranceUploadPath}
        />
        <DemandeEnvoyeeDialog
          demande={demandeEnvoyee}
          onClose={() => setDemandeEnvoyee(undefined)}
        />
      </BookingContext.Provider>
    )) || <FullScreenLoader />
  )
}
