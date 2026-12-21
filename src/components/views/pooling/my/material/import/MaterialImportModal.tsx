import { useQuery } from '@apollo/client/react'
import { Box, HStack, Kbd, Text, VStack } from '@chakra-ui/react'
import { AnimatePresence, motion } from 'framer-motion'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuDownload,
  LuFileText,
  LuMousePointer2,
  LuPause,
  LuPlay,
  LuRotateCcw,
  LuUpload,
} from 'react-icons/lu'

import { withContextRequestHeader } from '@/auth/contextRequestHeader'
import { useAuth } from '@/auth/useAuth'
import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import { env } from '@/config/env'
import {
  NetworkShowView_NetworkDocument,
  NetworkShowView_NetworkQuery,
  NetworkShowView_NetworkQueryVariables,
} from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'
import { useTracking } from '@/hooks/useTracking'

import { useImportManager, useImportStats } from './importManager'
import { ImportProgressBar } from './ImportProgressBar'
import { ImportTable } from './ImportTable'
import { createParser } from './parsers'
import type { MaterialImportRow } from './types'

interface MaterialImportModalProps {
  isOpen: boolean
  onClose: () => void
  onImportSuccess: () => void
}

export const MaterialImportModal: React.FC<MaterialImportModalProps> = ({
  isOpen,
  onClose,
  onImportSuccess,
}) => {
  const { t, i18n } = useTranslation()
  const auth = useAuth()
  const parser = createParser()
  const { isNetwork, contextIri } = useContext()

  const translateParseError = useCallback(
    (error: string): string => {
      if (error === 'EMPTY_FILE')
        return t('pooling.my_materials.import.errors.emptyFile')
      if (error === 'FILE_READ_ERROR')
        return t('pooling.my_materials.import.errors.fileReadError')
      if (error.startsWith('NO_NAME_COLUMN:')) {
        const headers = error.replace('NO_NAME_COLUMN:', '')
        return t('pooling.my_materials.import.errors.noNameColumn', {
          headers,
        })
      }
      if (error.startsWith('PARSE_ERROR:')) {
        const message = error.replace('PARSE_ERROR:', '')
        return `${t(
          'pooling.my_materials.import.errors.parseError'
        )}: ${message}`
      }
      return error
    },
    [t]
  )

  const [file, setFile] = useState<File | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [parseError, setParseError] = useState<string | null>(null)
  const [selectedRows, setSelectedRows] = useState<string[]>([])
  const [sortedRows, setSortedRows] = useState<MaterialImportRow[]>([])

  const { data: networkContextData } = useQuery<
    NetworkShowView_NetworkQuery,
    NetworkShowView_NetworkQueryVariables
  >(NetworkShowView_NetworkDocument, {
    variables: {
      id: contextIri ?? '',
    },
    skip: !isNetwork || !contextIri,
  })

  const networkOwnerOptions = useMemo(
    () =>
      networkContextData?.network?.circles?.edges
        ?.map((edge) => edge?.node)
        .filter((circle): circle is NonNullable<typeof circle> =>
          Boolean(circle)
        )
        .sort((a, b) =>
          a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' })
        )
        .map((circle) => ({
          value: circle.slug,
          label: circle.name,
        })) ?? [],
    [networkContextData]
  )

  const { rows, isImporting, setRows, resetImport, pauseImport, resumeImport } =
    useImportManager()
  const { isComplete, isPaused } = useImportStats()

  const dropzoneBgColor = useColorModeValue('gray.50', 'gray.700')
  const dropzoneBorderColor = useColorModeValue('gray.200', 'gray.600')
  const dropzoneActiveBgColor = useColorModeValue('blue.50', 'blue.800')
  const dropzoneActiveBorderColor = useColorModeValue('blue.400', 'blue.400')

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  const processFile = useCallback(
    async (selectedFile: File) => {
      setFile(selectedFile)
      setParseError(null)

      try {
        const result = await parser.parse(selectedFile)

        if (result.success && result.data) {
          setRows(result.data)
          setParseError(null)
        } else {
          const errorMessage = result.error
            ? translateParseError(result.error)
            : t('pooling.my_materials.import.errors.parseError')
          setParseError(errorMessage)
          setRows([])
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? translateParseError(error.message)
            : t('pooling.my_materials.import.errors.parseError')
        setParseError(errorMessage)
        setRows([])
      }
    },
    [setRows, translateParseError, t, parser]
  )

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragOver(false)
      const files = [...e.dataTransfer.files]
      const selectedFile = files.find(
        (fileItem) =>
          fileItem.type ===
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
          fileItem.name.endsWith('.xlsx')
      )
      if (selectedFile) {
        await processFile(selectedFile)
      }
    },
    [processFile]
  )

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFile = e.target.files?.[0]
      if (selectedFile) {
        await processFile(selectedFile)
      }
    },
    [processFile]
  )

  const { startImport } = useImportManager()
  const { captureEvent, captureException } = useTracking()

  const handleStartImport = useCallback(async () => {
    if (!auth?.token || rows.length === 0) {
      return
    }

    const orderedRowsToImport =
      selectedRows.length > 0
        ? sortedRows.filter((row) => selectedRows.includes(row.id))
        : sortedRows.filter((row) => row.importStatus === 'pending')

    captureEvent('material_import_started', {
      materials_count: orderedRowsToImport.length,
      selected_count: selectedRows.length,
      circle_id: auth.user?.circleMemberships?.edges?.[0]?.node?.circle?.id,
    })

    try {
      await startImport(
        auth.token,
        () => {
          captureEvent('material_import_success', {
            materials_count: orderedRowsToImport.length,
            selected_count: selectedRows.length,
            circle_id:
              auth.user?.circleMemberships?.edges?.[0]?.node?.circle?.id,
          })
          onImportSuccess()
          setSelectedRows([])
        },
        i18n.language,
        orderedRowsToImport
      )
    } catch (error) {
      captureEvent('material_import_error', {
        materials_count: orderedRowsToImport.length,
        selected_count: selectedRows.length,
        circle_id: auth.user?.circleMemberships?.edges?.[0]?.node?.circle?.id,
        error_message: error instanceof Error ? error.message : 'Unknown error',
      })
      captureException(error as Error)
    }
  }, [
    auth?.token,
    rows.length,
    startImport,
    onImportSuccess,
    i18n.language,
    selectedRows,
    sortedRows,
    captureException,
  ])

  const resetModal = useCallback(() => {
    setFile(null)
    setParseError(null)
    setSelectedRows([])
    setSortedRows([])
    resetImport()
  }, [resetImport])

  const handleClose = useCallback(() => {
    if (isImporting) {
      resetImport()
    } else {
      resetModal()
    }
    onClose()
  }, [resetModal, onClose, isImporting, resetImport])

  useEffect(() => {
    if (!isOpen && !isImporting) {
      resetModal()
    }
  }, [isOpen, resetModal, isImporting])

  const downloadTemplate = useCallback(
    async (format: 'xlsx') => {
      try {
        const apiUrl = env.API_URL
        const response = await fetch(`${apiUrl}/materials/export`, {
          method: 'POST',
          headers: withContextRequestHeader({
            'Content-Type': 'application/json',
            Authorization: `Bearer ${auth?.token}`,
            'Accept-Language': i18n.language,
          }),
          body: JSON.stringify({}),
        })

        if (!response.ok) {
          throw new Error(`HTTP error: ${response.status}`)
        }

        const blob = await response.blob()
        const url = globalThis.URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `import-communo.${format}`
        document.body.append(link)
        link.click()
        link.remove()
        globalThis.URL.revokeObjectURL(url)
        captureEvent('template_downloaded', {
          format,
        })
      } catch (error) {
        captureException(error as Error)
      }
    },
    [auth?.token, captureEvent, captureException, i18n.language]
  )

  const displayStates = useMemo(() => {
    const showFileSelection =
      !file || (file && rows.length === 0 && !parseError)
    const showTable = file && rows.length > 0
    const showMainActionButton = showTable && !isComplete
    const showEmptyState = file && rows.length === 0 && !parseError

    return {
      showFileSelection,
      showTable,
      showMainActionButton,
      showEmptyState,
    }
  }, [file, rows.length, parseError, isComplete])

  const importButtonText = useMemo(() => {
    if (selectedRows.length > 0) {
      return `${t(
        'pooling.my_materials.import.buttons.startImport'
      )} (${selectedRows.length})`
    }
    return t('pooling.my_materials.import.buttons.startImport')
  }, [selectedRows.length, t])

  const mainActionButton = useMemo(() => {
    if (!isImporting) {
      return {
        onClick: handleStartImport,
        disabled: rows.length === 0,
        variant: undefined,
        colorScheme: undefined,
        icon: <LuPlay />,
        text: importButtonText,
      }
    }
    if (isPaused) {
      return {
        onClick: resumeImport,
        disabled: false,
        variant: undefined,
        colorScheme: 'green',
        icon: <LuPlay />,
        text: t('pooling.my_materials.import.buttons.resumeImport'),
      }
    }
    return {
      onClick: pauseImport,
      disabled: false,
      variant: 'outline' as const,
      colorScheme: 'yellow',
      icon: <LuPause />,
      text: t('pooling.my_materials.import.buttons.pauseImport'),
    }
  }, [
    isImporting,
    isPaused,
    rows.length,
    importButtonText,
    handleStartImport,
    resumeImport,
    pauseImport,
    t,
  ])

  return (
    <DialogRoot
      open={isOpen}
      onOpenChange={(details) => {
        if (!details.open) {
          handleClose()
        }
      }}
    >
      <DialogContent maxW="4xl">
        <DialogHeader>
          <DialogCloseTrigger />
        </DialogHeader>

        <DialogBody>
          <VStack gap={6} align="stretch">
            <AnimatePresence>
              {displayStates.showFileSelection && (
                <motion.div
                  key="file-selection"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <VStack gap={6} align="center" textAlign="center" py={4}>
                    <VStack gap={3}>
                      <Text
                        fontSize="lg"
                        fontWeight="semibold"
                        color="gray.700"
                        _dark={{
                          color: 'gray.300',
                        }}
                      >
                        {t('pooling.my_materials.import.modal.title')}
                      </Text>
                      <Text
                        fontSize="md"
                        color="gray.600"
                        _dark={{
                          color: 'gray.400',
                        }}
                        maxW="md"
                      >
                        {t('pooling.my_materials.import.modal.subtitle')}
                      </Text>
                    </VStack>

                    <Button
                      size="md"
                      variant="outline"
                      onClick={() => downloadTemplate('xlsx')}
                      colorScheme="blue"
                    >
                      <LuDownload />
                      {t('pooling.my_materials.import.modal.downloadTemplate')}
                    </Button>

                    <Text
                      fontSize="sm"
                      fontWeight="medium"
                      color="gray.600"
                      _dark={{ color: 'gray.400' }}
                    >
                      {t('pooling.my_materials.import.modal.selectFile')}
                    </Text>

                    <Box
                      border="2px dashed"
                      borderColor={
                        isDragOver
                          ? dropzoneActiveBorderColor
                          : dropzoneBorderColor
                      }
                      borderRadius="lg"
                      bg={isDragOver ? dropzoneActiveBgColor : dropzoneBgColor}
                      p={8}
                      textAlign="center"
                      cursor="pointer"
                      transition="all 0.2s"
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() =>
                        document
                          .querySelector<HTMLElement>('#file-input')
                          ?.click()
                      }
                      width="full"
                    >
                      <input
                        id="file-input"
                        type="file"
                        accept=".xlsx"
                        style={{ display: 'none' }}
                        onChange={handleFileSelect}
                      />

                      {file ? (
                        <VStack gap={2}>
                          <LuFileText size={24} />
                          <Text fontWeight="medium">{file.name}</Text>
                          <Text fontSize="sm" color="gray.500">
                            {(file.size / 1024).toFixed(1)} KB
                          </Text>
                        </VStack>
                      ) : (
                        <VStack gap={2}>
                          <LuUpload size={24} />
                          <Text fontWeight="medium">
                            {t(
                              'pooling.my_materials.import.modal.dragDropText'
                            )}
                          </Text>
                          <Text fontSize="sm" color="gray.500">
                            {t(
                              'pooling.my_materials.import.modal.acceptedFormat'
                            )}
                          </Text>
                        </VStack>
                      )}
                    </Box>

                    {parseError && (
                      <Box
                        p={4}
                        bg="red.50"
                        border="1px"
                        borderColor="red.200"
                        borderRadius="md"
                        width="full"
                      >
                        <Text color="red.600" fontSize="sm">
                          {parseError}
                        </Text>
                      </Box>
                    )}
                  </VStack>
                </motion.div>
              )}

              {displayStates.showEmptyState && (
                <motion.div
                  key="empty-state"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <Box
                    p={6}
                    textAlign="center"
                    bg="brand.50"
                    border="1px"
                    borderColor="brand.200"
                    borderRadius="md"
                  >
                    <Text color="brand.700" fontWeight="medium" mb={2}>
                      {t('pooling.my_materials.import.modal.noDataFound')}
                    </Text>
                    <Text color="brand.600" fontSize="sm">
                      {t(
                        'pooling.my_materials.import.modal.noDataFoundDescription'
                      )}
                    </Text>
                    <Button
                      mt={4}
                      size="sm"
                      variant="outline"
                      onClick={() => setFile(null)}
                    >
                      {t('pooling.my_materials.import.modal.tryAnotherFile')}
                    </Button>
                  </Box>
                </motion.div>
              )}

              {displayStates.showTable && (
                <motion.div
                  key="import-table"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <VStack gap={4} align="stretch">
                    <ImportProgressBar />
                    <ImportTable
                      rows={rows}
                      onImportSuccess={onImportSuccess}
                      selectedRows={selectedRows}
                      onSelectionChange={setSelectedRows}
                      onSortedRowsChange={setSortedRows}
                      isNetworkContext={isNetwork}
                      managementOptions={networkOwnerOptions}
                    />
                  </VStack>
                </motion.div>
              )}
            </AnimatePresence>
          </VStack>
        </DialogBody>

        <DialogFooter>
          <HStack justify="space-between" width="100%">
            {displayStates.showFileSelection ? (
              <Box />
            ) : (
              <Box
                fontSize="xs"
                color="gray.500"
                fontStyle="italic"
                p={3}
                bg="gray.50"
                borderRadius="sm"
                border="1px"
                borderColor="gray.200"
                _dark={{
                  color: 'gray.400',
                  bg: 'gray.800',
                  borderColor: 'gray.700',
                }}
              >
                <VStack gap={2} align="start">
                  <HStack gap={1}>
                    <Kbd>{t('global:keyboard.shift')}</Kbd>
                    <Text>+</Text>
                    <LuMousePointer2 size={14} />
                    <Text>
                      {t('pooling.my_materials.import.tips.shiftClick')}
                    </Text>
                  </HStack>
                  <HStack gap={1}>
                    <Kbd>↑</Kbd>
                    <Kbd>↓</Kbd>
                    <Text>
                      {t('pooling.my_materials.import.tips.arrowKeys')}
                    </Text>
                  </HStack>
                  <HStack gap={1}>
                    <Kbd>{t('global:keyboard.space')}</Kbd>
                    <Text>
                      {t('pooling.my_materials.import.tips.spaceKey')}
                    </Text>
                  </HStack>
                  <HStack gap={1}>
                    <Kbd>{t('global:keyboard.shift')}</Kbd>
                    <Text>+</Text>
                    <Kbd>{t('global:keyboard.space')}</Kbd>
                    <Text>
                      {t('pooling.my_materials.import.tips.shiftSpace')}
                    </Text>
                  </HStack>
                  <HStack gap={1}>
                    <Kbd>{t('global:keyboard.ctrl')}</Kbd>
                    <Text>+</Text>
                    <Kbd>A</Kbd>
                    <Text>{t('pooling.my_materials.import.tips.ctrlA')}</Text>
                  </HStack>
                </VStack>
              </Box>
            )}

            <HStack>
              {!displayStates.showFileSelection && (
                <Button
                  variant="outline"
                  onClick={handleClose}
                  disabled={isImporting && !isPaused}
                >
                  {isComplete
                    ? t('pooling.my_materials.import.buttons.close')
                    : t('pooling.my_materials.import.buttons.cancel')}
                </Button>
              )}

              {displayStates.showMainActionButton && (
                <Button
                  onClick={mainActionButton.onClick}
                  disabled={mainActionButton.disabled}
                  variant={mainActionButton.variant}
                  colorScheme={mainActionButton.colorScheme}
                >
                  {mainActionButton.icon}
                  {mainActionButton.text}
                </Button>
              )}

              {(isComplete || parseError) &&
                !displayStates.showFileSelection && (
                  <Button onClick={resetModal} variant="outline">
                    <LuRotateCcw />
                    {t('pooling.my_materials.import.buttons.restart')}
                  </Button>
                )}
            </HStack>
          </HStack>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
