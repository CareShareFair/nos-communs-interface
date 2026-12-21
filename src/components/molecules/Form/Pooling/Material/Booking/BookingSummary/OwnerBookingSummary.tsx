import { useApolloClient, useMutation } from '@apollo/client/react'
import { Box, Input, Stack, Text, Textarea } from '@chakra-ui/react'
import { moneyFormat } from '@utils/money'
import { randomTrans } from '@utils/random'
import * as React from 'react'
import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { RainbowButton } from '@/components/atoms/Button'
import { Field } from '@/components/ui/field'
import { InputGroup } from '@/components/ui/input-group'
import { BookingContext } from '@/contexts/BookingContext'
import { BookingSummaryApplyBookingDocument } from '@/graphql/api/generated'

import { getApplyErrorMessage } from './applyErrorMessage'
import { BookingChecklistInlineItems } from './BookingChecklistInlineItems'
import { BookingSummaryBorrowerBlock } from './BookingSummaryBorrowerBlock'
import { Props } from './types'
import { useBookingSummaryChecklist } from './useBookingSummaryChecklist'

const parsePrice = (value: string): number =>
  Number.parseFloat(value.replace(',', '.'))

/**
 * Someone managing the material books it directly — for themselves, a friend outside the
 * platform, or a member picked as borrower. No message to the owner: the booking is confirmed
 * at once, at the estimated price or a lower one, with an optional private note.
 */
export const OwnerBookingSummary = ({
  booking,
  material,
  buttonState,
  setButtonState,
  setStep,
  onApply,
  submitDisabled,
  submitDisabledReason,
  isOwner,
  borrower,
  onBorrowerChange,
}: Props) => {
  const { t, i18n } = useTranslation()
  const client = useApolloClient()
  const bookingContext = React.use(BookingContext)
  const [apply] = useMutation(BookingSummaryApplyBookingDocument, {
    update() {
      refetchActiveApolloQueries(client)
    },
  })

  const {
    localChecklist,
    allChecklistCompleted,
    handleChecklistChange,
    saveChecklistData,
  } = useBookingSummaryChecklist(booking.material?.id ?? '')

  const estimateInEuros = (booking.price ?? 0) / 100
  // A recurring booking is sent by another mutation, which keeps the estimate.
  const canLowerPrice = estimateInEuros > 0 && !onApply
  const [price, setPrice] = useState('')
  const [note, setNote] = useState('')

  // A new estimate (other dates, quantity, options) starts again from its own price.
  useEffect(() => {
    setPrice('')
  }, [booking.id, booking.price])

  const parsedPrice = price.trim() === '' ? estimateInEuros : parsePrice(price)
  const priceInvalid =
    canLowerPrice &&
    (Number.isNaN(parsedPrice) ||
      parsedPrice < 0 ||
      parsedPrice > estimateInEuros)

  const forMember =
    borrower?.type === 'user' || borrower?.type === 'circle'
      ? borrower.label
      : null

  const loadingButtonState = {
    loadingText: t('pooling.show.booking.summary.button.pending'),
    bgGradient: 'linear(to-l, purple.400, pink.400)',
    color: 'white',
    loading: true,
  }

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (priceInvalid) return
    const ownerNote = note.trim() || null

    if (onApply) {
      onApply({ id: booking.id, message: '', ownerNote })
      return
    }

    setButtonState(loadingButtonState)

    try {
      const result = await apply({
        variables: {
          id: booking.id,
          ownerNote,
          ownerPriceInEuros:
            canLowerPrice && parsedPrice < estimateInEuros ? parsedPrice : null,
        },
      })

      const updatedBooking =
        result.data?.changeStatusMaterialBooking?.materialBooking

      if (!updatedBooking) {
        toast.error(randomTrans(t, 'pooling.show.booking.validate.error', 5))
        setButtonState(null)
        return
      }

      if (localChecklist.length > 0) {
        const serverItems = (updatedBooking.returnChecklistItems?.edges ?? [])
          .map((e) => e?.node)
          .filter((n): n is NonNullable<typeof n> => n != null)

        await saveChecklistData(serverItems)
      }

      setStep('pending')
      bookingContext?.setBooking(updatedBooking)
    } catch (err) {
      setButtonState(null)
      toast.error(getApplyErrorMessage(err, t))
    }
  }

  const disabledReason = submitDisabled
    ? submitDisabledReason
    : !allChecklistCompleted
      ? t('pooling.booking.checklist.booking.incompleteDisabledReason')
      : undefined
  const disabledReasonId = useId()

  return (
    booking?.periods && (
      <Box textAlign="left">
        <Box bg="white" _dark={{ bg: 'gray.900' }} borderRadius="xl" p={4}>
          <form onSubmit={onSubmit}>
            <BookingSummaryBorrowerBlock
              isOwner={isOwner}
              borrower={borrower}
              onBorrowerChange={onBorrowerChange}
              material={material}
            />
            <Text fontSize="sm" color="fg.muted" mb={4}>
              {forMember
                ? t('pooling.show.booking.summary.owner.hintForMember', {
                    borrowerName: forMember,
                  })
                : t('pooling.show.booking.summary.owner.hint')}
            </Text>

            <Stack gap={4}>
              {canLowerPrice && (
                <Field
                  label={t('pooling.show.booking.summary.owner.price.label')}
                  helperText={t(
                    'pooling.show.booking.summary.owner.price.helper',
                    {
                      estimate: moneyFormat(estimateInEuros, i18n.language),
                    }
                  )}
                  errorText={
                    priceInvalid
                      ? t('pooling.show.booking.summary.owner.price.tooHigh')
                      : undefined
                  }
                >
                  <InputGroup endElement="€">
                    <Input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      max={estimateInEuros}
                      value={price}
                      placeholder={estimateInEuros.toFixed(2)}
                      onChange={(e) => setPrice(e.target.value)}
                    />
                  </InputGroup>
                </Field>
              )}

              <Field
                label={t('pooling.show.booking.summary.owner.note.label')}
                helperText={t('pooling.show.booking.summary.owner.note.helper')}
              >
                <Textarea
                  rows={3}
                  maxLength={1000}
                  value={note}
                  placeholder={t(
                    'pooling.show.booking.summary.owner.note.placeholder'
                  )}
                  onChange={(e) => setNote(e.target.value)}
                />
              </Field>
            </Stack>

            <BookingChecklistInlineItems
              items={localChecklist}
              onChange={handleChecklistChange}
            />

            <Box textAlign="right">
              <RainbowButton
                type="submit"
                mt="1rem"
                {...buttonState}
                disabled={
                  submitDisabled ||
                  buttonState?.loading ||
                  !allChecklistCompleted ||
                  priceInvalid
                }
                aria-describedby={disabledReason ? disabledReasonId : undefined}
              >
                {t('pooling.show.booking.summary.owner.submit')}
              </RainbowButton>
            </Box>
            {disabledReason && (
              <Text
                id={disabledReasonId}
                mt={2}
                fontSize="sm"
                color="fg.muted"
                textAlign="center"
              >
                {disabledReason}
              </Text>
            )}
          </form>
        </Box>
      </Box>
    )
  )
}
