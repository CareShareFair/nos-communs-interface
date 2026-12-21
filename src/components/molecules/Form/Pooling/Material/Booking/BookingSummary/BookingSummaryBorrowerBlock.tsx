import { Box, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  BorrowerPickerDialog,
  BorrowerPickerInlineSelect,
} from '@/components/molecules/Form/Pooling/Material/Booking/BorrowerPicker'
import { Button } from '@/components/ui/button'
import { useContext } from '@/hooks/useContext'

import type { Props as BookingSummaryProps } from './types'

type Props = Pick<
  BookingSummaryProps,
  'isOwner' | 'borrower' | 'onBorrowerChange' | 'material'
>

/**
 * In a circle context: who the request is sent on behalf of — the circle for a
 * member, or (for an owner) a borrower picked in the circle.
 */
export function BookingSummaryBorrowerBlock({
  isOwner,
  borrower,
  onBorrowerChange,
  material,
}: Props) {
  const { t } = useTranslation()
  const { isCircle, contextName, contextSlug } = useContext()
  const [pickerDialogOpen, setPickerDialogOpen] = useState(false)

  return (
    <>
      {isCircle && !isOwner && (
        <Box
          mb={3}
          px={3}
          py={2}
          borderRadius="md"
          bg="brand.50"
          _dark={{ bg: 'purple.900/30' }}
        >
          <Text fontSize="sm" color="brand.700" _dark={{ color: 'purple.200' }}>
            {contextName
              ? t(
                  'pooling.show.booking.summary.message.circleContextHintWithName',
                  {
                    circleName: contextName,
                  }
                )
              : t('pooling.show.booking.summary.message.circleContextHint')}
          </Text>
        </Box>
      )}
      {isOwner && isCircle && onBorrowerChange && borrower && (
        <Box
          mb={3}
          px={3}
          py={2}
          borderRadius="md"
          bg="brand.50"
          display="flex"
          alignItems="center"
          justifyContent="space-between"
          _dark={{ bg: 'purple.900/30' }}
        >
          {/* network length > 0 typically means it can be shared */}
          {material?.pricings?.edges?.some((p) => p?.node?.circle !== null) ? (
            <>
              <Text
                fontSize="sm"
                color="brand.700"
                _dark={{ color: 'purple.200' }}
              >
                {borrower.type === 'self'
                  ? t(
                      'pooling.show.booking.summary.message.circleContextHintWithName',
                      {
                        circleName: contextName,
                      }
                    )
                  : t('pooling.show.booking.borrowerPicker.onBehalfOf', {
                      name: borrower.label,
                    })}
              </Text>
              <Button
                size="xs"
                variant="outline"
                colorPalette="brand"
                flexShrink={0}
                ml={3}
                onClick={() => setPickerDialogOpen(true)}
              >
                {t('pooling.show.booking.borrowerPicker.changeBorrower')}
              </Button>
              <BorrowerPickerDialog
                open={pickerDialogOpen}
                onOpenChange={setPickerDialogOpen}
                materialId={material.id}
                circleSlug={contextSlug ?? ''}
                availabilityScope="BOTH"
                onSelect={onBorrowerChange}
              />
            </>
          ) : (
            <BorrowerPickerInlineSelect
              circleSlug={contextSlug ?? ''}
              borrower={borrower}
              onBorrowerChange={onBorrowerChange}
            />
          )}
        </Box>
      )}
    </>
  )
}
