import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useMutation, useQuery } from '@apollo/client/react'
import { Box, Card, Container, Flex, Heading } from '@chakra-ui/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { PrimaryButton } from '@/components/atoms/Button'
import { ToggleViewTableAndCardMode } from '@/components/atoms/Button/ToggleViewTableAndCardMode'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { TabNavigationLayout } from '@/components/layout/TabNavigationLayout'
import { BulkActionBar } from '@/components/molecules/ActionBar/BulkActionBar'
import { CardListSwiper } from '@/components/molecules/CardListSwiper'
import { SelectableUserListCard } from '@/components/molecules/Cards/UserListCard/SelectableUserListCard'
import { CtaVertical } from '@/components/molecules/CTA/CtaVertical'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { UserListTable } from '@/components/molecules/Table/User/UserLists/UserListTable'
import { inUserSpace } from '@/components/templates/AccountManagement/inUserSpace'
import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Pagination } from '@/components/ui/pagination'
import {
  MyList_DeleteListDocument,
  MyListsDocument,
  MyListsQuery,
} from '@/graphql/api/generated'
import { useBulkActions } from '@/hooks/useBulkActions'
import { usePagination } from '@/hooks/usePagination'
import { useTracking } from '@/hooks/useTracking'
import { useViewMode, ViewMode } from '@/hooks/useViewMode'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import { NewUserListModal } from './NewUserListModal'

const DEFAULT_PAGE_SIZE = 8

const MyLists = () => {
  const { t } = useTranslation()
  const { captureEvent } = useTracking()
  const auth = useAuth()
  const [deleting, setDeleting] = useState(false)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const hasInitiallyLoaded = useRef(false)
  const [stableData, setStableData] = useState<MyListsQuery>()

  const [viewMode, setViewMode] = useViewMode<ViewMode.Table | ViewMode.Card>(
    ViewMode.Card
  )
  const pagination = usePagination({ pageSize })
  const [deleteList] = useMutation(MyList_DeleteListDocument)

  const { data, loading, refetch } = useQuery(MyListsDocument, {
    variables: pagination.variables,
  })

  useEffect(() => {
    if (data?.userLists?.edges && !loading) {
      setStableData(data)
      hasInitiallyLoaded.current = true
    }
  }, [data, loading])

  const handlePageSizeChange = useCallback(
    (newPageSize: number) => {
      setPageSize(newPageSize)
      pagination.resetPagination()
    },
    [pagination]
  )

  const currentData = stableData || data
  const listsData = useMemo(
    () =>
      currentData?.userLists?.edges
        ?.map((edge) => edge.node)
        .filter((node) => node != null) || [],
    [currentData?.userLists?.edges]
  )

  const onDelete = useCallback(
    async (id: string) => {
      setDeleting(true)

      const listToDelete = listsData.find((list) => list.id === id)

      try {
        await deleteList({
          variables: { id },
          refetchQueries: [
            {
              query: MyListsDocument,
              variables: pagination.variables,
            },
          ],
        })

        if (listToDelete) {
          captureEvent('user_list_deleted', {
            list_id: listToDelete.id,
            list_name: listToDelete.name,
            list_slug: listToDelete.slug,
            deletion_mode: 'individual',
            users_count: listToDelete.users?.totalCount || 0,
          })
        }

        toast.success(t('toasts:pooling.my_lists.index.actions.delete.success'))
      } catch {
        toast.error(t('toasts:pooling.my_lists.index.actions.delete.error'))
      } finally {
        setDeleting(false)
      }
    },
    [deleteList, pagination.variables, t, listsData, captureEvent]
  )

  const tableRows = useMemo(() => {
    if (!currentData?.userLists?.edges) return []

    return currentData.userLists.edges.map((edge) => {
      const { node } = edge

      if (!node) return null

      return {
        id: node.id,
        slug: node.slug,
        name: node.name,
        users: node.users,
        actions: (
          <Flex
            alignItems="center"
            gap={3}
            justifyContent="flex-end"
            flexWrap="wrap"
          >
            <Link
              to={generatePath(UserRoutes.EditMyList, {
                slug: node.slug,
              })}
            >
              <PrimaryButton>{t('global:edit')}</PrimaryButton>
            </Link>
            <Button onClick={() => onDelete(node.id!)} disabled={deleting}>
              {t('global:delete')}
            </Button>
          </Flex>
        ),
      }
    })
  }, [currentData?.userLists?.edges, onDelete, deleting, t])

  const createDeleteMutation = useCallback(
    (id: string) => () => {
      const listToDelete = listsData.find((list) => list.id === id)

      return deleteList({
        variables: { id },
      }).then((res) => {
        if (CombinedGraphQLErrors.is(res.error)) {
          throw new Error(t('pooling.my_lists.index.dialog.delete.error'))
        }

        if (listToDelete) {
          captureEvent('user_list_deleted', {
            list_id: listToDelete.id,
            list_name: listToDelete.name,
            list_slug: listToDelete.slug,
            deletion_mode: 'bulk',
            users_count: listToDelete.users?.totalCount || 0,
          })
        }

        return res
      })
    },
    [deleteList, t, listsData, captureEvent]
  )

  const bulkActions = useBulkActions({
    items: listsData,
    createDeleteMutation,
    onSuccess: (deletedCount) => {
      captureEvent('user_lists_bulk_deleted', {
        deleted_count: deletedCount,
        deletion_mode: 'bulk',
        total_lists_before: listsData.length,
      })

      toast.success(
        t('pooling.my_lists.index.actions.delete.success', {
          count: deletedCount,
        })
      )
      refetch()
    },
    onError: () => {
      toast.error(t('toasts:pooling.my_lists.index.actions.delete.error'))
    },
  })

  const cardBgColor = useColorModeValue('white', 'gray.800')
  const hasData = (currentData?.userLists?.edges?.length || 0) > 0
  const pageInfo = data?.userLists?.pageInfo
  const totalCount = data?.userLists?.totalCount || 0

  const emptyState = (
    <CtaVertical
      title={t('pooling.my_lists.index.empty.title')}
      description={t('pooling.my_lists.index.empty.description', {
        context: auth?.user?.gender,
      })}
      emphasisColor="brand.fg"
      buttons={[
        {
          key: 'create_list_btn',
          component: (
            <NewUserListModal
              label={t('pooling.my_lists.index.empty.button')}
            />
          ),
        },
      ]}
    />
  )

  if (loading && !hasInitiallyLoaded.current) {
    return <FullScreenLoader />
  }

  return (
    <>
      <Meta title={t('pooling.my_lists.meta.title')} />

      <Container>
        <Heading size="3xl" py="6">
          {t('pooling.my_lists.index.title')}
        </Heading>

        <Card.Root mb="20" rounded="2xl" bgColor={cardBgColor}>
          <Card.Body gap={10}>
            <TabNavigationLayout
              tabs={[]}
              actions={[
                {
                  key: 'toggleViewMode',
                  component: (
                    <ToggleViewTableAndCardMode
                      viewMode={viewMode}
                      onClick={setViewMode}
                    />
                  ),
                },
                {
                  key: 'newListButton',
                  component: (
                    <NewUserListModal
                      label={t('pooling.my_lists.index.actions.new')}
                    />
                  ),
                },
              ]}
            >
              {(() => {
                if (!hasData) {
                  return emptyState
                }

                return (
                  <>
                    {viewMode === ViewMode.Table ? (
                      <UserListTable
                        lists={tableRows.filter((item) => item !== null)}
                        emptyState={emptyState}
                        bulkActions={bulkActions}
                      />
                    ) : (
                      <Box mt={10}>
                        <CardListSwiper
                          items={listsData}
                          getKey={(listData) => listData.id}
                          columns={{ base: 1, md: 3, lg: 4 }}
                          gap={10}
                          loading={loading}
                          renderCard={(listData) => (
                            <SelectableUserListCard
                              listData={listData}
                              isSelected={bulkActions.selectedItemIds.includes(
                                listData.id
                              )}
                              isSelectionMode={bulkActions.isSelectionMode}
                              onSelectionChange={
                                bulkActions.toggleItemSelection
                              }
                            />
                          )}
                        />
                      </Box>
                    )}
                    <Pagination
                      pageInfo={pageInfo}
                      totalCount={totalCount}
                      pageSize={pageSize}
                      onNextPage={pagination.goToNextPage}
                      onPreviousPage={pagination.goToPreviousPage}
                      onPageSizeChange={handlePageSizeChange}
                      pageSizeOptions={[8, 16, 32]}
                    />
                  </>
                )
              })()}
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
          'pooling.my_lists.index.actions.delete.confirm.description',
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

export const MyListsView = inUserSpace(MyLists)
