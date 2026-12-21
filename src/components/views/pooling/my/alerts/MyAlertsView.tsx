import {
  Box,
  Card,
  Container,
  Heading,
  IconButton,
  useBreakpointValue,
} from '@chakra-ui/react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { FaTrash } from 'react-icons/fa'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { TabNavigationLayout } from '@/components/layout/TabNavigationLayout'
import { BulkActionBar } from '@/components/molecules/ActionBar/BulkActionBar'
import { CardListSwiper } from '@/components/molecules/CardListSwiper'
import { SelectableSearchAlertCard } from '@/components/molecules/Cards/SearchAlertCard/SelectableSearchAlertCard'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { AlertsTable } from '@/components/molecules/Table/Material/Search/AlertsTable'
import { inUserSpace } from '@/components/templates/AccountManagement/inUserSpace'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Pagination } from '@/components/ui/pagination'
import { useContext } from '@/hooks/useContext'
import { ViewMode } from '@/hooks/useViewMode'
import { modeAffiche } from '@/nosCommuns/liste/affichage'
import { BasculeAffichage } from '@/nosCommuns/liste/BasculeAffichage'
import {
  BoutonSelectionner,
  useModeSelection,
} from '@/nosCommuns/liste/BoutonSelectionner'
import { LigneListe, ListeLignes } from '@/nosCommuns/liste/LigneListe'

import { MyAlertsEmptyState } from './MyAlertsEmptyState'
import { useSavedSearchesContext } from './savedSearchesWording'
import { useMyAlerts } from './useMyAlerts'
import { useMyAlertsTableRows } from './useMyAlertsTableRows'

/**
 * "My searches": the saved searches (and their alerts) of the signed-in user, as cards or as a
 * table, with the alert switch, "reopen the search" and deletion (single or in bulk).
 */
export const MyAlerts = () => {
  const { t } = useTranslation()
  const { isCircle } = useContext()
  const context = useSavedSearchesContext(isCircle ? 'circle' : undefined)
  const cardBgColor = useColorModeValue('white', 'gray.800')
  const my = useMyAlerts()
  const {
    ui,
    alerts,
    loading,
    deleting,
    onDelete,
    bulkActions,
    onToggleAlert,
    togglingId,
  } = my
  const tableRows = useMyAlertsTableRows(my)
  const surTelephone = useBreakpointValue({ base: true, md: false })
  const mode = modeAffiche(ui.viewMode, surTelephone)
  const selection = useModeSelection(bulkActions.clearSelection, mode)

  const deleteIconButton = useCallback(
    (id: string) => (
      <IconButton
        aria-label={t('global:delete')}
        size="sm"
        variant="ghost"
        rounded="full"
        disabled={deleting}
        onClick={() => onDelete(id)}
      >
        <FaTrash />
      </IconButton>
    ),
    [deleting, onDelete, t]
  )

  if (loading && !my.hasQueryResult) {
    return <FullScreenLoader />
  }

  const hasData = alerts.length > 0
  const emptyState = <MyAlertsEmptyState />

  return (
    <>
      <Meta title={t('pooling.my_alerts.meta.title', { context })} />

      <Container>
        <Heading size="3xl" py="6">
          {t('pooling.my_alerts.index.title', { context })}
        </Heading>

        <Card.Root mb="20" rounded="2xl" bgColor={cardBgColor}>
          <Card.Body gap={10}>
            <TabNavigationLayout
              tabs={[]}
              actions={[
                ...(mode === ViewMode.List && hasData
                  ? [
                      {
                        key: 'selectionner',
                        component: (
                          <BoutonSelectionner
                            actif={selection.actif}
                            onClick={selection.basculer}
                          />
                        ),
                      },
                    ]
                  : []),
                {
                  key: 'toggleViewMode',
                  component: (
                    <BasculeAffichage
                      viewMode={ui.viewMode}
                      onClick={ui.setViewMode}
                    />
                  ),
                },
              ]}
            >
              {!hasData ? (
                emptyState
              ) : (
                <>
                  {mode === ViewMode.List ? (
                    // Nos Communs (17 décembre 2026) : une ligne par recherche, ses critères, son
                    // alerte et ses actions (les mêmes que le tableau).
                    <Box mt={4}>
                      <ListeLignes>
                        {tableRows.map((row) => (
                          <li key={row.id}>
                            <LigneListe
                              titre={row.name}
                              complement={row.criteria}
                              selection={
                                selection.actif
                                  ? {
                                      cochee:
                                        bulkActions.selectedItemIds.includes(
                                          row.id ?? ''
                                        ),
                                      onChange: () =>
                                        bulkActions.toggleItemSelection(
                                          row.id ?? ''
                                        ),
                                      libelle: row.name ?? '',
                                    }
                                  : undefined
                              }
                              pastilles={row.alert}
                              actions={row.actions}
                            />
                          </li>
                        ))}
                      </ListeLignes>
                    </Box>
                  ) : mode === ViewMode.Table ? (
                    <AlertsTable
                      alerts={tableRows}
                      emptyState={emptyState}
                      refetch={my.refetch}
                      bulkActions={bulkActions}
                    />
                  ) : (
                    <Box mt={10}>
                      <CardListSwiper
                        items={alerts}
                        getKey={(alert) => alert.id}
                        columns={{ base: 1, lg: 2, '2xl': 3 }}
                        gap={4}
                        loading={loading}
                        renderCard={(alert) => (
                          <SelectableSearchAlertCard
                            alert={alert}
                            button={deleteIconButton(alert.id)}
                            onToggleAlert={onToggleAlert}
                            toggling={togglingId === alert.id}
                            isSelected={bulkActions.selectedItemIds.includes(
                              alert.id
                            )}
                            isSelectionMode={bulkActions.isSelectionMode}
                            onSelectionChange={bulkActions.toggleItemSelection}
                          />
                        )}
                      />
                    </Box>
                  )}
                  <Pagination
                    pageInfo={my.pageInfo}
                    totalCount={my.totalCount}
                    pageSize={ui.pageSize}
                    onNextPage={my.pagination.goToNextPage}
                    onPreviousPage={my.pagination.goToPreviousPage}
                    onPageSizeChange={my.handlePageSizeChange}
                    pageSizeOptions={[9, 18, 36]}
                  />
                </>
              )}
            </TabNavigationLayout>
          </Card.Body>
        </Card.Root>
      </Container>

      <BulkActionBar
        selectedCount={bulkActions.selectedItemIds.length}
        onDelete={bulkActions.openDeleteDialog}
        isDeleting={bulkActions.isActive}
        onClearSelection={bulkActions.clearSelection}
      />

      <ConfirmDialog
        title={t('global:delete')}
        description={t(
          'pooling.my_alerts.index.actions.delete.confirm.description',
          { count: bulkActions.selectedItemIds.length }
        )}
        progressText={'global:progress'}
        onConfirm={bulkActions.handleBatchDelete}
        open={bulkActions.isDeleteDialogOpen}
        setOpen={(v) =>
          v ? bulkActions.openDeleteDialog() : bulkActions.closeDeleteDialog()
        }
        isActive={bulkActions.isActive}
        progress={bulkActions.progress}
      />
    </>
  )
}

export const MyAlertsView = inUserSpace(MyAlerts)
