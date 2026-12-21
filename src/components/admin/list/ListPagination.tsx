import { Button, chakra, HStack, IconButton, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu'

import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'

import { pageCount } from './core/pagination'

/** The page numbers around the current one, with the first and the last: 1 … 4 5 6 … 12. */
export function pageWindow(page: number, count: number): Array<number | 'gap'> {
  const pages = new Set([1, count, page - 1, page, page + 1])
  const sorted = [...pages]
    .filter((p) => p >= 1 && p <= count)
    .sort((a, b) => a - b)
  const items: Array<number | 'gap'> = []
  sorted.forEach((p, index) => {
    if (index > 0 && p - sorted[index - 1] > 1) items.push('gap')
    items.push(p)
  })
  return items
}

export function ListPagination({
  page,
  total,
  pageSize,
  pageSizes,
  onPageChange,
  onPageSizeChange,
}: {
  page: number
  total: number
  pageSize: number
  pageSizes: readonly number[]
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}) {
  const { t } = useTranslation()
  const count = pageCount(total, pageSize)

  return (
    <HStack justify="space-between" wrap="wrap" gap="4">
      <chakra.nav aria-label={t('admin:list.pagination.label')}>
        <HStack gap="1" wrap="wrap">
          <IconButton
            size="sm"
            variant="ghost"
            aria-label={t('admin:list.pagination.previous')}
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <LuChevronLeft aria-hidden />
          </IconButton>
          {pageWindow(Math.min(page, count), count).map((item, index) =>
            item === 'gap' ? (
              <Text key={`gap-${index}`} px="1" color="fg.muted" aria-hidden>
                …
              </Text>
            ) : (
              <Button
                key={item}
                size="sm"
                variant={item === page ? 'solid' : 'ghost'}
                aria-current={item === page ? 'page' : undefined}
                aria-label={t('admin:list.pagination.page', { page: item })}
                onClick={() => onPageChange(item)}
              >
                {item}
              </Button>
            )
          )}
          <IconButton
            size="sm"
            variant="ghost"
            aria-label={t('admin:list.pagination.next')}
            disabled={page >= count}
            onClick={() => onPageChange(page + 1)}
          >
            <LuChevronRight aria-hidden />
          </IconButton>
        </HStack>
      </chakra.nav>
      <HStack gap="2">
        <Text fontSize="sm" color="fg.muted">
          {t('admin:list.pagination.pageOf', { page, count })}
        </Text>
        <NativeSelectRoot size="sm" width="24">
          <NativeSelectField
            aria-label={t('admin:list.pagination.pageSize')}
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
          >
            {pageSizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </NativeSelectField>
        </NativeSelectRoot>
      </HStack>
    </HStack>
  )
}
