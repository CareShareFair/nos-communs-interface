import { useQuery } from '@apollo/client/react'
import { Card, Container, Flex, Heading, Stack } from '@chakra-ui/react'
import React, { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { Meta } from '@/components/atoms/Meta/Meta'
import { TabNavigationLayout } from '@/components/layout/TabNavigationLayout'
import { useColorModeValue } from '@/components/ui/color-mode'
import { MultiSelect } from '@/components/ui/multi-select'
import { Switch } from '@/components/ui/switch'
import {
  MyBookingsCountsDocument,
  MyBookingsListDocument,
  NetworkShowView_NetworkDocument,
  NetworkShowView_NetworkQuery,
  NetworkShowView_NetworkQueryVariables,
} from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'
import { useMyBookingsStore } from '@/hooks/useMyBookingsStore'
import { DocumentsGardes } from '@/nosCommuns/documents/DocumentsGardes'
import {
  BoutonSelectionner,
  useModeSelection,
} from '@/nosCommuns/liste/BoutonSelectionner'
import { persistMyBookingsTabForRole } from '@/utils/myBookingsNavigationPreference'

import { BookingListCounters, countsFromQuery } from './list/BookingListViews'
import { BookingPreviewDrawer } from './list/BookingPreviewDrawer'
import { BookingsModeSwitch } from './list/BookingsModeSwitch'
import { MyBookingsBreadcrumb } from './list/MyBookingsBreadcrumb'
import { MyBookingsBulkBar } from './list/MyBookingsBulkBar'
import { MyBookingsListSection } from './list/MyBookingsListSection'
import type { MyBookingRow } from './list/types'
import { useBookingPreview } from './list/useBookingPreview'
import { useBookingsBulkArchive } from './list/useBookingsBulkArchive'
import { BookingsPlanningView } from './planning/BookingsPlanningView'
import { MyBookingTabs, useMyBookingTabs } from './useMyBookingTabs'

type Role = 'owner' | 'applicant'

type MyBookingsViewBaseProps = {
  role: Role
  slug?: string
}

/**
 * "Mes réservations": counters of what needs attention, the views as chips, and the bookings of
 * the picked view as rows, the most pressing first.
 */
export const MyBookingsViewBase = ({ role, slug }: MyBookingsViewBaseProps) => {
  const { t } = useTranslation()
  const { isCircle, isNetwork, contextIri } = useContext()
  const store = useMyBookingsStore(role, slug)
  const {
    filters,
    view,
    setView,
    mode,
    setMode,
    scopeVariables,
    queryVariables,
    countsVariables,
    updateFilters,
  } = store
  const tabs = useMyBookingTabs()
  const preview = useBookingPreview()

  useEffect(() => {
    persistMyBookingsTabForRole(role)
  }, [role])

  // The list follows the server on each visit: a booking changes elsewhere (its page, the other
  // party), and a cached list would keep showing what it was.
  const { loading, error, data, refetch } = useQuery(MyBookingsListDocument, {
    variables: queryVariables,
    fetchPolicy: 'cache-and-network',
    nextFetchPolicy: 'cache-first',
  })
  const { data: countsData, refetch: refetchCounts } = useQuery(
    MyBookingsCountsDocument,
    { variables: countsVariables, fetchPolicy: 'cache-and-network' }
  )
  const { data: networkContextData } = useQuery<
    NetworkShowView_NetworkQuery,
    NetworkShowView_NetworkQueryVariables
  >(NetworkShowView_NetworkDocument, {
    variables: { id: contextIri ?? '' },
    skip: !isNetwork || !contextIri,
  })

  const materialBookings = data?.materialBookings
  const bookings: MyBookingRow[] =
    materialBookings?.edges
      ?.map((edge) => edge?.node)
      .filter((booking): booking is MyBookingRow => booking != null) ?? []
  const counts = countsFromQuery(countsData)

  const networkCircleOptions = React.useMemo(
    () =>
      networkContextData?.network?.circles?.edges
        ?.map((edge) => edge?.node)
        .filter((circle): circle is NonNullable<typeof circle> =>
          Boolean(circle)
        )
        .map((circle) => ({ value: circle.slug, label: circle.name })) ?? [],
    [networkContextData]
  )

  // A network follows its communities' bookings: it decides and archives none of them.
  const ownerMayBulk = role === 'owner' && !isNetwork
  const unarchive = view === 'finished'
  const refreshList = () => {
    void refetch()
    void refetchCounts()
  }
  const bulkActions = useBookingsBulkArchive(bookings, unarchive, refreshList)
  // A selection only stands for the rows it was made on: another view, page or filter drops it,
  // so an action never runs on bookings that are no longer shown.
  const { clearSelection } = bulkActions
  useEffect(() => {
    clearSelection()
  }, [queryVariables, mode, clearSelection])
  // Nos Communs (17 décembre 2026) : les cases à cocher n'apparaissent qu'après « Sélectionner »,
  // comme dans la galerie photo d'un téléphone ; « Terminé » les retire et vide la sélection.
  const selection = useModeSelection(clearSelection, mode)
  const selecting = selection.actif

  const cardBgColor = useColorModeValue('white', 'gray.800')
  const currentTab =
    role === 'owner' ? MyBookingTabs.AS_OWNER : MyBookingTabs.REQUESTS
  const context = isCircle ? 'circle' : isNetwork ? 'network' : undefined
  const metaTitleKey = isCircle
    ? `pooling.booking.index.meta.title_circle_${role}`
    : 'pooling.booking.index.meta.title'

  return (
    <>
      <Meta title={t(metaTitleKey)} />
      <Container>
        <MyBookingsBreadcrumb />
        <Heading size="3xl" py="6">
          {t('menu.my.bookings_circle', { context })}
        </Heading>
        <Card.Root mb="20" rounded="2xl" bgColor={cardBgColor}>
          <Card.Body gap={6}>
            <TabNavigationLayout
              tabs={tabs}
              activeTab={currentTab}
              actions={[
                ...(isNetwork
                  ? [
                      {
                        key: 'networkCircleFilter',
                        component: (
                          <MultiSelect
                            options={networkCircleOptions}
                            value={
                              filters.filters?.selectedNetworkCircleSlugs ?? []
                            }
                            onChange={(selectedNetworkCircleSlugs) =>
                              updateFilters({ selectedNetworkCircleSlugs })
                            }
                            placeholder={t('pooling.filters.selectCommunities')}
                            noOptionsMessage={t(
                              'pooling.filters.noCommunities'
                            )}
                          />
                        ),
                      },
                    ]
                  : []),
                ...(role === 'applicant' && isCircle
                  ? [
                      {
                        key: 'filterByMyRequests',
                        component: (
                          <Switch
                            colorPalette="brand"
                            checked={Boolean(
                              filters.filters?.filterByMyRequests
                            )}
                            onCheckedChange={(e: { checked: boolean }) =>
                              updateFilters({ filterByMyRequests: e.checked })
                            }
                          >
                            {t(
                              'pooling.booking.index.actions.filterByMyRequests'
                            )}
                          </Switch>
                        ),
                      },
                    ]
                  : []),
              ]}
            >
              <Stack gap={5} mt={2}>
                <Flex justify="flex-end" align="center" gap={2} wrap="wrap">
                  {ownerMayBulk && mode === 'list' ? (
                    <BoutonSelectionner
                      actif={selection.actif}
                      onClick={selection.basculer}
                      aide={t('pooling.booking.listView.selectModeHelp')}
                    />
                  ) : null}
                  <BookingsModeSwitch mode={mode} onChange={setMode} />
                </Flex>
                <BookingListCounters
                  side={role}
                  view={mode === 'list' ? view : undefined}
                  counts={counts}
                  onPick={(next) => {
                    setMode('list')
                    setView(next)
                  }}
                />
                {mode !== 'list' ? (
                  <BookingsPlanningView
                    scopeVariables={scopeVariables}
                    mode={mode}
                    onOpen={preview.open}
                  />
                ) : (
                  <MyBookingsListSection
                    role={role}
                    store={store}
                    counts={counts}
                    bookings={bookings}
                    loading={loading}
                    hasData={Boolean(data)}
                    error={Boolean(error)}
                    pageInfo={materialBookings?.pageInfo}
                    totalCount={materialBookings?.totalCount ?? 0}
                    selectable={ownerMayBulk && selecting}
                    bulkActions={bulkActions}
                    onOpenPreview={preview.open}
                  />
                )}
              </Stack>
            </TabNavigationLayout>
          </Card.Body>
        </Card.Root>
        {/* Nos Communs : documents des prêts supprimés, gardés pour l'autre personne. */}
        <DocumentsGardes />
      </Container>

      {ownerMayBulk && selecting && mode === 'list' ? (
        <MyBookingsBulkBar
          bookings={bookings}
          unarchive={unarchive}
          bulkActions={bulkActions}
          onDone={refreshList}
        />
      ) : null}
      <BookingPreviewDrawer
        bookingId={preview.bookingId}
        onClose={preview.close}
        finalFocusEl={preview.finalFocusEl}
      />
    </>
  )
}
