import { Box, HStack, Text, VStack } from '@chakra-ui/react'
import type { MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPlus } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

import type { MaterialOptionListRow as RowType } from '../lib/materialOptionsUtils'
import { MaterialOptionsListRowCard } from './MaterialOptionListRow'

type Props = {
  listMaxH: string
  loading: boolean
  rows: RowType[]
  cardBg: string
  cardBorder: string
  cardHoverBg: string
  deleting: boolean
  formIsSubmitting: boolean
  activeDisplayForRow: (row: RowType) => boolean
  onRowClick: (row: RowType) => void
  onStockClick: (row: RowType, e: MouseEvent) => void
  onDeleteClick: (row: RowType, e: MouseEvent) => void
  onActiveChange: (row: RowType, nextActive: boolean) => void
  onOpenCreate: () => void
}

export const MaterialOptionsList = ({
  listMaxH,
  loading,
  rows,
  cardBg,
  cardBorder,
  cardHoverBg,
  deleting,
  formIsSubmitting,
  activeDisplayForRow,
  onRowClick,
  onStockClick,
  onDeleteClick,
  onActiveChange,
  onOpenCreate,
}: Props) => {
  const { t } = useTranslation()
  return (
    <>
      <Box
        maxH={listMaxH}
        overflowY="auto"
        pr={1}
        css={{
          scrollbarGutter: 'stable',
        }}
      >
        <VStack align="stretch" gap={3}>
          {loading ? (
            <Box
              px={4}
              py={3}
              rounded="lg"
              borderWidth="1px"
              borderColor={cardBorder}
              bg={cardBg}
              aria-busy="true"
              aria-label={t('pooling.form.addons.loading')}
            >
              <HStack align="flex-start" justify="space-between" gap={3}>
                <HStack align="flex-start" gap={3} flex="1" minW={0}>
                  <Skeleton boxSize="48px" rounded="md" flexShrink={0} />
                  <VStack align="start" gap={2} flex="1" minW={0} w="full">
                    <Skeleton
                      height="18px"
                      width={{ base: '70%', md: '45%' }}
                    />
                    <Skeleton height="14px" width="100%" />
                    <Skeleton
                      height="14px"
                      width={{ base: '50%', md: '30%' }}
                    />
                    <HStack gapX={3} gapY={1} flexWrap="wrap" w="full">
                      <Skeleton height="12px" width="104px" />
                      <Skeleton height="12px" width="128px" />
                    </HStack>
                  </VStack>
                </HStack>
                <Skeleton boxSize="32px" rounded="md" flexShrink={0} />
              </HStack>
            </Box>
          ) : rows.length === 0 ? (
            <Text color="fg.muted" fontSize="sm" py={2} px={1}>
              {t('pooling.form.addons.empty')}
            </Text>
          ) : (
            rows.map((r) => (
              <MaterialOptionsListRowCard
                key={r.id}
                row={r}
                cardBg={cardBg}
                cardBorder={cardBorder}
                cardHoverBg={cardHoverBg}
                deleting={deleting}
                formIsSubmitting={formIsSubmitting}
                activeDisplay={activeDisplayForRow(r)}
                onRowClick={onRowClick}
                onStockClick={onStockClick}
                onDeleteClick={onDeleteClick}
                onActiveChange={onActiveChange}
              />
            ))
          )}
        </VStack>
      </Box>

      <Button w="full" variant="outline" onClick={onOpenCreate}>
        <HStack gap={2}>
          <LuPlus size={18} aria-hidden />
          <span>{t('pooling.form.addons.create')}</span>
        </HStack>
      </Button>
    </>
  )
}
