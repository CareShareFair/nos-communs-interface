import {
  Box,
  Button,
  Flex,
  HStack,
  Image,
  Input,
  Table,
  Text,
} from '@chakra-ui/react'
import React, { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPlus, LuRefreshCw, LuTrash2 } from 'react-icons/lu'

import { ThreeDotsMenu } from '@/components/atoms/Menu/ThreeDotsMenu'
import { Pagination } from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'

import type { useBookingUnitsOptions } from './useBookingUnitsOptions'

type BookingInstancesTableProps = Pick<
  ReturnType<typeof useBookingUnitsOptions>,
  | 'canManageInstances'
  | 'showInstancesUnitsBlock'
  | 'isLoadingInstances'
  | 'displayedInstances'
  | 'allMaterialInstances'
  | 'editedInstances'
  | 'setSwapDialogData'
  | 'handleRemoveInstance'
  | 'addableCount'
  | 'addCount'
  | 'setAddCount'
  | 'handleAddInstances'
  | 'instancesPageInfo'
  | 'instancesPageSize'
  | 'setInstancesPageSize'
  | 'setInstancesBeforeCursor'
  | 'setInstancesAfterCursor'
> & {
  booking: { requestedQuantity: number }
  materialThumbnailUrl: string | null
}

/** The units assigned to a booking: table, add footer and pagination. */
const BookingInstancesTableBase = ({
  booking,
  materialThumbnailUrl,
  canManageInstances,
  showInstancesUnitsBlock,
  isLoadingInstances,
  displayedInstances,
  allMaterialInstances,
  editedInstances,
  setSwapDialogData,
  handleRemoveInstance,
  addableCount,
  addCount,
  setAddCount,
  handleAddInstances,
  instancesPageInfo,
  instancesPageSize,
  setInstancesPageSize,
  setInstancesBeforeCursor,
  setInstancesAfterCursor,
}: BookingInstancesTableProps) => {
  const { t } = useTranslation()

  return (
    <>
      {showInstancesUnitsBlock && (
        <Box
          maxH="700px"
          overflowY="auto"
          overflowX="auto"
          borderRadius="lg"
          borderWidth="1px"
        >
          <Table.Root size="sm" variant="outline" minW="max-content">
            <Table.Header
              position="sticky"
              top={0}
              zIndex={1}
              bg="bg.subtle"
              shadow="sm"
            >
              <Table.Row bg="bg.subtle">
                <Table.ColumnHeader w="50px" textAlign="center">
                  {t('pooling.booking.instances.columnNumber')}
                </Table.ColumnHeader>
                <Table.ColumnHeader>
                  {t('pooling.booking.instances.columnIdentifier')}
                </Table.ColumnHeader>
                {canManageInstances && <Table.ColumnHeader w="50px" />}
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {isLoadingInstances && displayedInstances.length === 0
                ? Array.from({
                    length: Math.min(booking.requestedQuantity, 5),
                  }).map((_, i) => (
                    <Table.Row key={`skeleton-${i}`}>
                      <Table.Cell w="50px">
                        <Skeleton height="4" width="6" />
                      </Table.Cell>
                      <Table.Cell>
                        <HStack gap={2}>
                          <Skeleton
                            boxSize="28px"
                            borderRadius="md"
                            flexShrink={0}
                          />
                          <Skeleton height="4" width="24" />
                        </HStack>
                      </Table.Cell>
                      {canManageInstances && (
                        <Table.Cell w="50px">
                          <Skeleton height="8" width="8" borderRadius="md" />
                        </Table.Cell>
                      )}
                    </Table.Row>
                  ))
                : displayedInstances.map((instance, index) => {
                    const alternatives = allMaterialInstances.filter(
                      (mi) => !displayedInstances.some((d) => d.id === mi.id)
                    )
                    return (
                      <Table.Row key={instance.id}>
                        <Table.Cell
                          textAlign="center"
                          color="fg.muted"
                          fontSize="xs"
                        >
                          {index + 1}
                        </Table.Cell>
                        <Table.Cell>
                          <HStack gap={2}>
                            {materialThumbnailUrl && (
                              <Box
                                boxSize="28px"
                                borderRadius="md"
                                flexShrink={0}
                                overflow="hidden"
                              >
                                <Image
                                  src={materialThumbnailUrl}
                                  alt=""
                                  w="full"
                                  h="full"
                                  objectFit="cover"
                                />
                              </Box>
                            )}
                            <Text fontSize="sm">
                              {instance.serialNumber ||
                                t('pooling.booking.instances.noSerialNumber')}
                            </Text>
                          </HStack>
                        </Table.Cell>
                        {canManageInstances && (
                          <Table.Cell textAlign="center">
                            <ThreeDotsMenu
                              ariaLabel="actions"
                              onSelect={(key) => {
                                if (key === 'swap')
                                  setSwapDialogData({
                                    mode: 'swap',
                                    index,
                                    currentId: instance.id,
                                  })
                                else if (key === 'remove')
                                  handleRemoveInstance(index)
                              }}
                              buttons={[
                                ...(alternatives.length > 0
                                  ? [
                                      {
                                        key: 'swap',
                                        label: t(
                                          'pooling.booking.instances.swap'
                                        ),
                                        icon: <LuRefreshCw />,
                                      },
                                    ]
                                  : []),
                                ...(displayedInstances.length > 1
                                  ? [
                                      {
                                        key: 'remove',
                                        label: t(
                                          'pooling.booking.instances.remove'
                                        ),
                                        icon: <LuTrash2 />,
                                        destructive: true,
                                      },
                                    ]
                                  : []),
                              ]}
                            />
                          </Table.Cell>
                        )}
                      </Table.Row>
                    )
                  })}
            </Table.Body>
            {canManageInstances && addableCount > 0 && (
              <Table.Footer
                position="sticky"
                bottom={0}
                zIndex={1}
                bg="bg.subtle"
                shadow="sm"
              >
                <Table.Row bg="bg.subtle" borderTopWidth="1px">
                  <Table.Cell colSpan={3} py={2}>
                    <Flex gap={2} align="center" wrap="wrap">
                      <Input
                        type="number"
                        size="sm"
                        w="80px"
                        min={1}
                        max={addableCount}
                        value={addCount}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10)
                          setAddCount(
                            !Number.isNaN(v) && v >= 1
                              ? Math.min(addableCount, v)
                              : 1
                          )
                        }}
                        aria-label={t(
                          'pooling.booking.instances.addCountLabel'
                        )}
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAddInstances(addCount)}
                      >
                        <LuPlus />
                        {t('pooling.booking.instances.addCount', {
                          count: addCount,
                        })}
                      </Button>
                    </Flex>
                  </Table.Cell>
                </Table.Row>
              </Table.Footer>
            )}
          </Table.Root>
        </Box>
      )}

      {!editedInstances && instancesPageInfo && (
        <Pagination
          pageInfo={instancesPageInfo}
          loading={isLoadingInstances}
          compact
          setBeforeCursor={(c) => {
            setInstancesBeforeCursor(c ?? undefined)
            if (c != null) setInstancesAfterCursor(undefined)
          }}
          setAfterCursor={(c) => {
            setInstancesAfterCursor(c ?? undefined)
            if (c != null) setInstancesBeforeCursor(undefined)
          }}
          currentPageSize={instancesPageSize}
          onPageSizeChange={(size) => {
            setInstancesPageSize(size)
            setInstancesBeforeCursor(undefined)
            setInstancesAfterCursor(undefined)
          }}
          pageSizeOptions={[5, 10, 20, 50]}
          showPageSizeSelector
        />
      )}
    </>
  )
}

export const BookingInstancesTable = memo(BookingInstancesTableBase)
