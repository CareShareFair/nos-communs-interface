import { Box, HStack, Text, VStack } from '@chakra-ui/react'
import { motion } from 'framer-motion'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { EmphasisText } from '@/components/atoms/Text/EmphasisText'

import { useImportStats } from './importManager'

export const ImportProgressBar: React.FC = () => {
  const { t } = useTranslation()
  const {
    totalRows,
    completedRows,
    errorRows,
    processingRows,
    pendingRows,
    progress,
    isComplete,
  } = useImportStats()

  if (totalRows === 0) {
    return null
  }
  const completeBg =
    errorRows > 0
      ? 'linear-gradient(90deg, #48BB78 0%, #F56565 100%)'
      : 'brand.400'

  return (
    <Box
      p={4}
      bg="gray.50"
      _dark={{ bg: 'gray.800', borderColor: 'gray.600' }}
      borderRadius="md"
      border="1px"
      borderColor="gray.200"
    >
      <VStack gap={3} align="stretch">
        <HStack justify="space-between">
          <Text
            fontSize="sm"
            fontWeight="medium"
            color="gray.700"
            _dark={{ color: 'gray.300' }}
          >
            {t('pooling.my_materials.import.progress.title')}
          </Text>
          <Text fontSize="sm" color="gray.500">
            {progress}%
          </Text>
        </HStack>

        <Box
          position="relative"
          h="8px"
          bg="gray.200"
          _dark={{ bg: 'gray.700' }}
          borderRadius="full"
          overflow="hidden"
        >
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            style={{
              height: '100%',
              background: isComplete
                ? completeBg
                : 'linear-gradient(90deg, #ffde59 0%,#ff9f1c 100%)',
              borderRadius: '9999px',
            }}
          />
        </Box>

        <HStack wrap="wrap" gap={4} fontSize="sm">
          <HStack gap={1} color="gray.600" _dark={{ color: 'gray.400' }}>
            <EmphasisText color="gray.600">
              {t('pooling.my_materials.import.progress.total', {
                count: totalRows,
              })}
            </EmphasisText>
          </HStack>

          {completedRows > 0 && (
            <HStack gap={1} color="green.600" _dark={{ color: 'green.400' }}>
              <EmphasisText color="green.600">
                {t('pooling.my_materials.import.progress.success', {
                  count: completedRows,
                })}
              </EmphasisText>
            </HStack>
          )}

          {pendingRows > 0 && (
            <HStack gap={1} color="brand.600" _dark={{ color: 'brand.fg' }}>
              <EmphasisText color="brand.600">
                {t('pooling.my_materials.import.progress.pending', {
                  count: pendingRows,
                })}
              </EmphasisText>
            </HStack>
          )}

          {processingRows > 0 && (
            <HStack gap={1} color="brand.fg" _dark={{ color: 'brand.fg' }}>
              <EmphasisText color="brand.600">
                {t('pooling.my_materials.import.progress.processing', {
                  count: processingRows,
                })}
              </EmphasisText>
            </HStack>
          )}

          {errorRows > 0 && (
            <HStack gap={1} color="red.600" _dark={{ color: 'red.400' }}>
              <EmphasisText color="red.600">
                {t('pooling.my_materials.import.progress.errors', {
                  count: errorRows,
                })}
              </EmphasisText>
            </HStack>
          )}
        </HStack>

        {isComplete && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Text
              fontSize="sm"
              fontWeight="medium"
              color={errorRows > 0 ? 'orange.600' : 'green.600'}
              _dark={{
                color: errorRows > 0 ? 'orange.400' : 'green.400',
              }}
              textAlign="center"
            >
              {errorRows > 0
                ? t(
                    'pooling.my_materials.import.progress.completedWithErrors',
                    { count: errorRows }
                  )
                : t(
                    'pooling.my_materials.import.progress.completedSuccessfully'
                  )}
            </Text>
          </motion.div>
        )}
      </VStack>
    </Box>
  )
}
