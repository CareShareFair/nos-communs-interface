import { Box, HStack, Spinner, Table, Text, VStack } from '@chakra-ui/react'
import { AnimatePresence, motion } from 'framer-motion'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuPlay, LuTrash2, LuX } from 'react-icons/lu'

import { useAuth } from '@/auth/useAuth'
import { OwnershipMaterialForm } from '@/components/atoms/Form/Material/Ownership/OwnershipMaterialForm'
import type { OwnershipMaterialOption } from '@/components/atoms/Form/Material/Ownership/OwnershipMaterialForm.types'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { env } from '@/config/env'

import {
  importSingleRow,
  useImportManager,
  useImportStore,
} from './importManager'
import type { ImageImportData, MaterialImportRow } from './types'

const USER_MANAGEMENT_OPTION = '__user_management__'

type ManagementFormValues = {
  mainOwnership: string | null | undefined
}

function getManagementFormValue(value: string | null | undefined) {
  if (value === undefined) return undefined
  if (value === null) return USER_MANAGEMENT_OPTION
  return value
}

/** Displayable preview src (data URL, http(s), internal path). */
function materialImportPreviewSrc(
  imageRef: string | ImageImportData
): string | undefined {
  const url = typeof imageRef === 'string' ? imageRef : imageRef.url
  const t = url.trim()
  if (!t) return undefined
  const lower = t.toLowerCase()
  if (lower.startsWith('data:image/')) return t
  if (lower.startsWith('http://') || lower.startsWith('https://')) return t
  if (t.startsWith('/material_images/')) {
    const base = String(env.API_URL ?? '').replace(/\/$/, '')
    return base ? `${base}${t}` : t
  }
  return undefined
}

const ManagementEditor = ({
  value,
  options,
  disabled,
  onChange,
}: {
  value: string | null | undefined
  options: OwnershipMaterialOption[]
  disabled: boolean
  onChange: (value: string | null | undefined) => void
}) => {
  const { control, watch } = useForm<ManagementFormValues>({
    defaultValues: {
      mainOwnership: getManagementFormValue(value),
    },
  })

  const selected = watch('mainOwnership')
  useEffect(() => {
    // At first render, watch can be undefined before controller registration.
    // Avoid emitting updates during this transient state when prop already has a value.
    if (selected === undefined && value !== undefined) {
      return
    }

    let normalized: string | null | undefined
    if (selected === USER_MANAGEMENT_OPTION) {
      normalized = null
    } else if (!selected) {
      normalized = undefined
    } else {
      normalized = selected
    }
    if (normalized === value) {
      return
    }
    onChange(normalized)
  }, [selected, onChange, value])

  return (
    <Box
      opacity={disabled ? 0.7 : 1}
      pointerEvents={disabled ? 'none' : 'auto'}
    >
      <OwnershipMaterialForm<ManagementFormValues>
        inputName="mainOwnership"
        control={control}
        options={options}
      />
    </Box>
  )
}

interface ImportTableProps {
  rows: MaterialImportRow[]
  onImportSuccess: () => void
  selectedRows: string[]
  onSelectionChange: (selectedRows: string[]) => void
  onSortedRowsChange: (sortedRows: MaterialImportRow[]) => void
  isNetworkContext?: boolean
  managementOptions?: Array<{ value: string; label: string }>
}

export const ImportTable: React.FC<ImportTableProps> = ({
  rows,
  onImportSuccess,
  selectedRows,
  onSelectionChange,
  onSortedRowsChange,
  isNetworkContext = false,
  managementOptions = [],
}) => {
  const { t, i18n } = useTranslation()
  const { isImporting, isPaused, deleteRows, updateRowData } =
    useImportManager()
  const auth = useAuth()
  const [sortField, setSortField] = useState<keyof MaterialImportRow>('name')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  const [lastSelectedIndex, setLastSelectedIndex] = useState<number | null>(
    null
  )
  const [lastActionWasDeselect, setLastActionWasDeselect] = useState(false)
  const [previewSelection, setPreviewSelection] = useState<string[]>([])
  const [isShiftPressed, setIsShiftPressed] = useState(false)
  const [focusedRowIndex, setFocusedRowIndex] = useState<number | null>(null)

  const ownershipOptionsWithUser = useMemo<OwnershipMaterialOption[]>(
    () => [
      {
        value: USER_MANAGEMENT_OPTION,
        label: t('pooling.my_materials.import.table.management.userDefault'),
      },
      ...managementOptions,
    ],
    [managementOptions, t]
  )

  const visibleRows = useMemo(() => {
    return rows.filter((row) => row.importStatus !== 'success')
  }, [rows])

  const isAllSelected =
    visibleRows.length > 0 && selectedRows.length === visibleRows.length

  const sortedRows = useMemo(() => {
    const sorted = [...visibleRows].sort((a, b) => {
      const aVal = a[sortField]
      const bVal = b[sortField]

      if (aVal === null || aVal === undefined) return 1
      if (bVal === null || bVal === undefined) return -1

      const comparison = String(aVal).localeCompare(String(bVal))
      return sortDirection === 'asc' ? comparison : -comparison
    })
    return sorted
  }, [visibleRows, sortField, sortDirection])

  // Notify parent of sort changes in an effect
  useEffect(() => {
    onSortedRowsChange(sortedRows)
  }, [sortedRows, onSortedRowsChange])

  const handleSort = useCallback(
    (field: keyof MaterialImportRow) => {
      if (sortField === field) {
        setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
      } else {
        setSortField(field)
        setSortDirection('asc')
      }
    },
    [sortField]
  )

  const handleRowSelection = useCallback(
    (rowId: string, isSelected: boolean) => {
      onSelectionChange(
        isSelected
          ? [...selectedRows, rowId]
          : selectedRows.filter((id) => id !== rowId)
      )
    },
    [onSelectionChange, selectedRows]
  )

  const getRowIndex = useCallback(
    (rowId: string) => {
      return sortedRows.findIndex((row) => row.id === rowId)
    },
    [sortedRows]
  )

  const getIntervalSelection = useCallback(
    (startIndex: number, endIndex: number) => {
      const start = Math.min(startIndex, endIndex)
      const end = Math.max(startIndex, endIndex)
      return sortedRows.slice(start, end + 1).map((row) => row.id)
    },
    [sortedRows]
  )

  const handleRowClick = useCallback(
    (rowId: string, event: React.MouseEvent) => {
      // Don't toggle if clicking on interactive elements
      if (
        (event.target as HTMLElement).closest('button, input, select, checkbox')
      ) {
        return
      }

      // Prevent text selection when using Shift+click
      if (event.shiftKey) {
        event.preventDefault()
      }

      const currentIndex = getRowIndex(rowId)

      if (event.shiftKey && lastSelectedIndex !== null) {
        // Shift+click: select/deselect interval based on last action
        const intervalIds = getIntervalSelection(
          lastSelectedIndex,
          currentIndex
        )

        if (lastActionWasDeselect) {
          // Deselect the interval
          onSelectionChange(
            selectedRows.filter((id) => !intervalIds.includes(id))
          )
        } else {
          // Select the interval
          const newSelection = [...selectedRows]
          for (const id of intervalIds) {
            if (!newSelection.includes(id)) {
              newSelection.push(id)
            }
          }
          onSelectionChange(newSelection)
        }
        setPreviewSelection([]) // Clear preview after selection
      } else {
        // Normal click: toggle single row
        const isSelected = selectedRows.includes(rowId)
        const willDeselect = isSelected

        handleRowSelection(rowId, !isSelected)
        setLastActionWasDeselect(willDeselect)
      }

      // Always update lastSelectedIndex to the current clicked row
      setLastSelectedIndex(currentIndex)
    },
    [
      selectedRows,
      handleRowSelection,
      lastSelectedIndex,
      lastActionWasDeselect,
      getRowIndex,
      getIntervalSelection,
      onSelectionChange,
    ]
  )

  const onSelectAll = useCallback(() => {
    onSelectionChange(visibleRows.map((row) => row.id))
    setLastSelectedIndex(null)
    setLastActionWasDeselect(false)
  }, [visibleRows, onSelectionChange])

  const onDeselectAll = useCallback(() => {
    onSelectionChange([])
    setLastSelectedIndex(null)
    setLastActionWasDeselect(true)
  }, [onSelectionChange])

  const handleRowHover = useCallback(
    (rowId: string, isEntering: boolean) => {
      if (isEntering && isShiftPressed && lastSelectedIndex !== null) {
        const currentIndex = getRowIndex(rowId)
        const intervalIds = getIntervalSelection(
          lastSelectedIndex,
          currentIndex
        )
        setPreviewSelection(intervalIds)
      } else if (!isEntering) {
        setPreviewSelection([])
      }
    },
    [isShiftPressed, lastSelectedIndex, getRowIndex, getIntervalSelection]
  )

  const onBulkDelete = useCallback(() => {
    deleteRows(selectedRows)
    onSelectionChange([])
  }, [selectedRows, deleteRows, onSelectionChange])

  const [bulkManagement, setBulkManagement] = useState<
    string | null | undefined
  >(undefined)
  useEffect(() => {
    if (!isNetworkContext) {
      return
    }

    if (selectedRows.length > 0 && bulkManagement === undefined) {
      setBulkManagement(null)
      return
    }

    if (selectedRows.length === 0 && bulkManagement !== undefined) {
      setBulkManagement(undefined)
    }
  }, [isNetworkContext, selectedRows.length, bulkManagement])

  const applyBulkManagement = useCallback(() => {
    if (selectedRows.length === 0) return
    selectedRows.forEach((rowId) => {
      updateRowData(rowId, { management: bulkManagement })
    })
  }, [selectedRows, bulkManagement, updateRowData])

  const onSingleImport = useCallback(
    async (rowId: string) => {
      if (!auth?.token) return

      const rowToImport = rows.find((row) => row.id === rowId)
      if (!rowToImport || rowToImport.importStatus !== 'pending') return

      // Use store's updateRowStatus function directly
      const { updateRowStatus } = useImportStore.getState()

      // Mark row as processing
      updateRowStatus(rowId, 'processing')

      try {
        const response = await importSingleRow(
          rowToImport,
          auth.token!,
          i18n.language
        )

        // Update row status based on response
        if (response.ok) {
          updateRowStatus(rowId, 'success')
          onImportSuccess()
        } else {
          const errorText = `HTTP ${response.status}`
          updateRowStatus(rowId, 'error', errorText)
        }
      } catch (error) {
        // Update row with error status
        const errorMessage =
          error instanceof Error ? error.message : 'Import failed'
        updateRowStatus(rowId, 'error', errorMessage)
      }
    },
    [auth?.token, rows, onImportSuccess, i18n.language]
  )

  // Keyboard navigation and selection
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Don't interfere if user is typing in an input field
      if ((event.target as HTMLElement).closest('input, select, textarea')) {
        return
      }

      if (event.key === 'Shift') {
        setIsShiftPressed(true)
        // Show preview when shift is pressed and we have a focused row
        if (focusedRowIndex !== null && lastSelectedIndex !== null) {
          const intervalIds = getIntervalSelection(
            lastSelectedIndex,
            focusedRowIndex
          )
          setPreviewSelection(intervalIds)
        }
        return
      }

      // Arrow key navigation
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()

        if (sortedRows.length === 0) return

        let newFocusIndex: number

        if (focusedRowIndex === null) {
          // No focused row, start at the beginning or end
          newFocusIndex = event.key === 'ArrowDown' ? 0 : sortedRows.length - 1
        } else if (event.key === 'ArrowDown') {
          // Move focus down
          newFocusIndex = Math.min(focusedRowIndex + 1, sortedRows.length - 1)
        } else {
          // Move focus up
          newFocusIndex = Math.max(focusedRowIndex - 1, 0)
        }

        setFocusedRowIndex(newFocusIndex)

        // If Shift is pressed, update preview selection
        if (event.shiftKey && lastSelectedIndex !== null) {
          const intervalIds = getIntervalSelection(
            lastSelectedIndex,
            newFocusIndex
          )
          setPreviewSelection(intervalIds)
        }

        return
      }

      // Space bar for selection
      if (event.key === ' ') {
        event.preventDefault()

        if (focusedRowIndex === null || sortedRows.length === 0) return

        const focusedRow = sortedRows[focusedRowIndex]
        if (!focusedRow) return

        if (event.shiftKey && lastSelectedIndex !== null) {
          // Shift+Space: select/deselect interval
          const intervalIds = getIntervalSelection(
            lastSelectedIndex,
            focusedRowIndex
          )

          if (lastActionWasDeselect) {
            // Deselect the interval
            onSelectionChange(
              selectedRows.filter((id) => !intervalIds.includes(id))
            )
          } else {
            // Select the interval
            const newSelection = [...selectedRows]
            for (const id of intervalIds) {
              if (!newSelection.includes(id)) {
                newSelection.push(id)
              }
            }
            onSelectionChange(newSelection)
          }
          setPreviewSelection([]) // Clear preview after selection
        } else {
          // Space: toggle single row
          const isSelected = selectedRows.includes(focusedRow.id)
          const willDeselect = isSelected

          handleRowSelection(focusedRow.id, !isSelected)
          setLastActionWasDeselect(willDeselect)
        }

        // Update lastSelectedIndex to current focused row
        setLastSelectedIndex(focusedRowIndex)
        return
      }

      // Escape to clear selection and focus
      if (event.key === 'Escape') {
        onSelectionChange([])
        setFocusedRowIndex(null)
        setLastSelectedIndex(null)
        setPreviewSelection([])
        return
      }

      // Ctrl+A or Cmd+A to select all
      if ((event.ctrlKey || event.metaKey) && event.key === 'a') {
        event.preventDefault()
        onSelectAll()
      }
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'Shift') {
        setIsShiftPressed(false)
        setPreviewSelection([]) // Clear preview when Shift is released
      }
    }

    globalThis.addEventListener('keydown', handleKeyDown)
    globalThis.addEventListener('keyup', handleKeyUp)

    return () => {
      globalThis.removeEventListener('keydown', handleKeyDown)
      globalThis.removeEventListener('keyup', handleKeyUp)
    }
  }, [
    focusedRowIndex,
    lastSelectedIndex,
    lastActionWasDeselect,
    sortedRows,
    selectedRows,
    handleRowSelection,
    getIntervalSelection,
    onSelectAll,
    onSelectionChange,
  ])

  if (visibleRows.length === 0) {
    return null
  }

  return (
    <VStack gap={4} align="stretch">
      <Box
        borderRadius="md"
        border="1px"
        borderColor="gray.200"
        _dark={{ borderColor: 'gray.700' }}
        overflow="hidden"
        maxHeight="40vh"
        overflowY="auto"
      >
        <Table.Root size="sm">
          <Table.Header
            position="sticky"
            top={0}
            zIndex={10}
            bg="white"
            _dark={{
              bg: 'gray.800',
              borderBottomColor: 'gray.700',
            }}
            borderBottom="1px"
            borderBottomColor="gray.200"
          >
            <Table.Row>
              <Table.ColumnHeader width="40px" textAlign="center">
                <Checkbox
                  checked={isAllSelected}
                  onCheckedChange={(details) => {
                    if (details.checked) {
                      onSelectAll()
                    } else {
                      onDeselectAll()
                    }
                  }}
                  disabled={isImporting && !isPaused}
                />
              </Table.ColumnHeader>
              <Table.ColumnHeader width="60px" textAlign="center">
                {t('pooling.my_materials.import.table.headers.number')}
              </Table.ColumnHeader>
              <Table.ColumnHeader
                cursor="pointer"
                _hover={{
                  bg: 'gray.50',
                  _dark: { bg: 'gray.800' },
                }}
                onClick={() => handleSort('name')}
                width="auto"
                minWidth="200px"
              >
                {t('pooling.my_materials.import.table.headers.name')}
                {sortField === 'name' &&
                  (sortDirection === 'asc' ? ' ↑' : ' ↓')}
              </Table.ColumnHeader>
              <Table.ColumnHeader
                width="150px"
                cursor="pointer"
                _hover={{
                  bg: 'gray.50',
                  _dark: { bg: 'gray.800' },
                }}
                onClick={() => handleSort('slug')}
              >
                {t('pooling.my_materials.import.table.headers.slug')}
                {sortField === 'slug' &&
                  (sortDirection === 'asc' ? ' ↑' : ' ↓')}
              </Table.ColumnHeader>
              <Table.ColumnHeader
                width="80px"
                textAlign="right"
                cursor="pointer"
                _hover={{
                  bg: 'gray.50',
                  _dark: { bg: 'gray.800' },
                }}
                onClick={() => handleSort('price')}
              >
                {t('pooling.my_materials.import.table.headers.price')}
                {sortField === 'price' &&
                  (sortDirection === 'asc' ? ' ↑' : ' ↓')}
              </Table.ColumnHeader>
              <Table.ColumnHeader width="80px" textAlign="center">
                {t('pooling.my_materials.import.table.headers.images')}
              </Table.ColumnHeader>
              {isNetworkContext ? (
                <Table.ColumnHeader width="220px" textAlign="left">
                  {t('pooling.my_materials.import.table.headers.management')}
                </Table.ColumnHeader>
              ) : null}
              <Table.ColumnHeader
                width="120px"
                textAlign="center"
              ></Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            <AnimatePresence>
              {sortedRows.map((row, index) => {
                const firstImagePreviewSrc = materialImportPreviewSrc(
                  row.images[0] ?? ''
                )
                const isSelected = selectedRows.includes(row.id)
                const isPreviewSelected = previewSelection.includes(row.id)
                const isPreviewDeselect =
                  isPreviewSelected && isSelected && lastActionWasDeselect
                const isPreviewSelect =
                  isPreviewSelected && !isSelected && !lastActionWasDeselect
                const isFocused = focusedRowIndex === index

                return (
                  <motion.tr
                    key={row.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    style={{
                      backgroundColor:
                        isSelected && !isPreviewDeselect
                          ? 'var(--chakra-colors-blue-100)'
                          : isPreviewSelect
                            ? 'var(--chakra-colors-blue-50)'
                            : isPreviewDeselect
                              ? 'var(--chakra-colors-red-50)'
                              : isFocused
                                ? 'var(--chakra-colors-blue-100)'
                                : undefined,
                      color:
                        (isSelected && !isPreviewDeselect) ||
                        isPreviewSelect ||
                        isFocused
                          ? 'var(--chakra-colors-blue-900)'
                          : isPreviewDeselect
                            ? 'var(--chakra-colors-red-700)'
                            : undefined,
                      cursor: 'pointer',
                      border: isPreviewSelect
                        ? '1px dashed var(--chakra-colors-blue-300)'
                        : isPreviewDeselect
                          ? '1px dashed var(--chakra-colors-red-400)'
                          : isFocused
                            ? '2px solid var(--chakra-colors-blue-400)'
                            : undefined,
                      outline: isFocused ? 'none' : undefined,
                      ...(isPreviewSelect || isPreviewDeselect
                        ? {
                            userSelect: 'none', // Prevent text selection
                            WebkitUserSelect: 'none', // Safari
                            MozUserSelect: 'none', // Firefox
                            msUserSelect: 'none', // IE/Edge
                          }
                        : {}),
                    }}
                    onClick={(e) => handleRowClick(row.id, e)}
                    onMouseEnter={() => handleRowHover(row.id, true)}
                    onMouseLeave={() => handleRowHover(row.id, false)}
                    className={
                      isSelected && !isPreviewDeselect
                        ? 'dark:bg-blue-800 dark:text-blue-100'
                        : isPreviewSelect
                          ? 'dark:bg-blue-900 dark:text-blue-200 dark:border-blue-600'
                          : isPreviewDeselect
                            ? 'dark:bg-red-900 dark:text-red-200 dark:border-red-600'
                            : isFocused
                              ? 'dark:bg-gray-700 dark:border-blue-400'
                              : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                    }
                  >
                    <Table.Cell
                      textAlign="center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(details) =>
                          handleRowSelection(row.id, !!details.checked)
                        }
                        disabled={isImporting && !isPaused}
                      />
                    </Table.Cell>
                    <Table.Cell textAlign="center">
                      <Text fontSize="xs" color="gray.500">
                        {index + 1}
                      </Text>
                    </Table.Cell>
                    <Table.Cell>
                      <Text fontSize="sm" fontWeight="medium" lineClamp={3}>
                        {row.name}
                      </Text>
                      {(row.brand || row.model) && (
                        <Text
                          fontSize="xs"
                          color="gray.500"
                          mt={1}
                          lineClamp={1}
                        >
                          {[row.brand, row.model].filter(Boolean).join(' - ')}
                        </Text>
                      )}
                    </Table.Cell>
                    <Table.Cell>
                      {row.slug ? (
                        <Text fontSize="xs" color="gray.600" lineClamp={1}>
                          {row.slug}
                        </Text>
                      ) : (
                        <Text fontSize="xs" color="gray.400" fontStyle="italic">
                          {t(
                            'pooling.my_materials.import.table.emptyValues.noSlug'
                          )}
                        </Text>
                      )}
                    </Table.Cell>
                    <Table.Cell textAlign="right">
                      {row.price !== null && row.price !== undefined ? (
                        <Text fontSize="sm" fontWeight="medium">
                          {row.price.toFixed(2)}€
                        </Text>
                      ) : (
                        <Text fontSize="xs" color="gray.400" fontStyle="italic">
                          {t(
                            'pooling.my_materials.import.table.emptyValues.noPrice'
                          )}
                        </Text>
                      )}
                    </Table.Cell>
                    <Table.Cell textAlign="center">
                      {row.images.length > 0 ? (
                        <HStack gap={2} justify="center" align="center">
                          {row.images[0] &&
                          materialImportPreviewSrc(row.images[0]) ? (
                            <Box
                              flexShrink={0}
                              width="40px"
                              height="40px"
                              borderRadius="md"
                              borderWidth="1px"
                              borderColor="gray.200"
                              _dark={{ borderColor: 'gray.600' }}
                              overflow="hidden"
                            >
                              <img
                                src={materialImportPreviewSrc(row.images[0])}
                                alt=""
                                loading="lazy"
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover',
                                  display: 'block',
                                }}
                              />
                            </Box>
                          ) : null}
                          <Text
                            fontSize="xs"
                            color="brand.fg"
                            _dark={{
                              color: 'blue.400',
                            }}
                          >
                            {row.images.length}
                          </Text>
                        </HStack>
                      ) : (
                        <Text fontSize="xs" color="gray.400" fontStyle="italic">
                          {t(
                            'pooling.my_materials.import.table.emptyValues.noImages'
                          )}
                        </Text>
                      )}
                    </Table.Cell>
                    {isNetworkContext ? (
                      <Table.Cell
                        onClick={(e) => e.stopPropagation()}
                        minW="220px"
                      >
                        <ManagementEditor
                          key={`${row.id}:${String(row.management)}`}
                          value={row.management}
                          options={ownershipOptionsWithUser}
                          disabled={isImporting && !isPaused}
                          onChange={(management) => {
                            if (management === row.management) return
                            updateRowData(row.id, { management })
                          }}
                        />
                      </Table.Cell>
                    ) : null}
                    <Table.Cell
                      textAlign="center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {row.importStatus === 'pending' ? (
                        <Button
                          size="xs"
                          colorScheme="blue"
                          onClick={() => onSingleImport(row.id)}
                          disabled={isImporting && !isPaused}
                        >
                          <LuPlay size={12} />
                          {t('pooling.my_materials.import.buttons.import')}
                        </Button>
                      ) : row.importStatus === 'processing' ? (
                        <Button size="xs" colorScheme="yellow" disabled>
                          <Spinner size="xs" />
                          {t('pooling.my_materials.import.status.processing')}
                        </Button>
                      ) : row.importStatus === 'error' ? (
                        <Button size="xs" colorScheme="red" disabled>
                          <LuX size={12} />
                          {t('pooling.my_materials.import.status.error')}
                        </Button>
                      ) : null}
                      {row.error && (
                        <Text
                          fontSize="xs"
                          color="red.500"
                          mt={1}
                          lineClamp={2}
                        >
                          {row.error}
                        </Text>
                      )}
                    </Table.Cell>
                  </motion.tr>
                )
              })}
            </AnimatePresence>
          </Table.Body>
        </Table.Root>
      </Box>

      <AnimatePresence initial={false}>
        {selectedRows.length > 0 && (
          <motion.div
            key="bulk-action-bar"
            initial={{ opacity: 0, y: 8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: 8, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            style={{ overflow: 'hidden' }}
          >
            <Box
              p={3}
              bg="brand.50"
              borderRadius="md"
              border="1px"
              borderColor="brand.200"
              _dark={{ bg: 'blue.900', borderColor: 'blue.700' }}
            >
              <HStack justify="space-between">
                <HStack gap={2}>
                  <Text fontSize="sm" fontWeight="medium">
                    {t('pooling.my_materials.import.table.selectedItems', {
                      count: selectedRows.length,
                    })}
                  </Text>
                </HStack>

                <HStack gap={2}>
                  {isNetworkContext ? (
                    <HStack gap={2} alignItems="center">
                      <Text fontSize="xs">
                        {t(
                          'pooling.my_materials.import.table.headers.management'
                        )}
                      </Text>
                      <Box minW="260px">
                        <ManagementEditor
                          key={`bulk:${String(bulkManagement)}:${selectedRows.length}`}
                          value={bulkManagement}
                          options={ownershipOptionsWithUser}
                          disabled={isImporting && !isPaused}
                          onChange={setBulkManagement}
                        />
                      </Box>
                      <Button
                        size="2xs"
                        variant="outline"
                        onClick={applyBulkManagement}
                        disabled={isImporting && !isPaused}
                      >
                        {t('global:save')}
                      </Button>
                    </HStack>
                  ) : null}
                  <Button
                    size="2xs"
                    variant="outline"
                    colorScheme="red"
                    onClick={onBulkDelete}
                    disabled={isImporting && !isPaused}
                  >
                    <LuTrash2 size={14} />
                    {t('global:delete')}
                  </Button>
                </HStack>
              </HStack>
            </Box>
          </motion.div>
        )}
      </AnimatePresence>
    </VStack>
  )
}
