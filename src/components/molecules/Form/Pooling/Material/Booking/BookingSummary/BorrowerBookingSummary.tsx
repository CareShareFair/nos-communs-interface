import { useApolloClient, useMutation } from '@apollo/client/react'
import { Box, Text, Textarea } from '@chakra-ui/react'
import { randomTrans } from '@utils/random'
import * as React from 'react'
import { useEffect, useId, useMemo, useState } from 'react'
import { FieldValues, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { useAuth } from '@/auth/useAuth'
import { RainbowButton } from '@/components/atoms/Button'
import { getMainOwnerFromId } from '@/components/molecules/Cards/MaterialCard/getMainOwnerFromIRI'
import { isMainOwnerUser } from '@/components/molecules/Cards/MaterialCard/types'
import { Field } from '@/components/ui/field'
import { BookingContext } from '@/contexts/BookingContext'
import { BookingSummaryApplyBookingDocument } from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'

import { getApplyErrorMessage } from './applyErrorMessage'
import { BookingChecklistInlineItems } from './BookingChecklistInlineItems'
import { BookingSummaryBorrowerBlock } from './BookingSummaryBorrowerBlock'
import { buildPoolingBookingSummaryAutoMessage } from './buildPoolingBookingSummaryAutoMessage'
import { Props } from './types'
import { useBookingSummaryChecklist } from './useBookingSummaryChecklist'

/** The request a borrower sends to the owner, with a message. */
export const BorrowerBookingSummary = ({
  booking,
  material,
  buttonState,
  setButtonState,
  setStep,
  isRecurring,
  recurrenceConfig,
  recurringSlots,
  startTime,
  endTime,
  onApply,
  submitDisabled,
  submitDisabledReason,
  isOwner,
  borrower,
  onBorrowerChange,
}: Props) => {
  const { t, i18n } = useTranslation()
  const client = useApolloClient()
  const auth = useAuth()
  const { isCircle, contextName } = useContext()

  const [apply] = useMutation(BookingSummaryApplyBookingDocument, {
    update() {
      refetchActiveApolloQueries(client)
    },
  })
  const bookingContext = React.use(BookingContext)
  const [messageUserEdited, setMessageUserEdited] = useState(false)
  const [mainOwnerName, setMainOwnerName] = useState<string>('')

  const {
    localChecklist,
    allChecklistCompleted,
    handleChecklistChange,
    saveChecklistData,
  } = useBookingSummaryChecklist(booking.material?.id ?? '')

  const { register, handleSubmit, setValue } = useForm<FieldValues>({
    defaultValues: {
      id: booking.id,
      message: '',
    },
  })

  const { onChange: onMessageChange, ...messageField } = register('message')

  useEffect(() => {
    getMainOwnerFromId(material.mainOwnership?.ownerIRI ?? '').then(
      (mainOwner) => {
        if (mainOwner && isMainOwnerUser(mainOwner)) {
          setMainOwnerName(mainOwner.firstname ?? '')
        }
      }
    )
  }, [material.mainOwnership?.ownerIRI])

  const autoMessage = useMemo(
    () =>
      buildPoolingBookingSummaryAutoMessage({
        booking,
        mainOwnerName,
        me:
          borrower?.type === 'user' || borrower?.type === 'circle'
            ? borrower.label
            : auth?.user?.firstname,
        isCircleContext: isCircle,
        circleContextName:
          borrower?.type === 'user' || borrower?.type === 'circle'
            ? null
            : contextName,
        t,
        language: i18n.resolvedLanguage ?? i18n.language,
        isRecurring,
        recurrenceConfig,
        recurringSlots,
        startTime,
        endTime,
      }),
    [
      booking,
      mainOwnerName,
      auth?.user?.firstname,
      isCircle,
      contextName,
      t,
      i18n.resolvedLanguage,
      i18n.language,
      isRecurring,
      recurrenceConfig,
      recurringSlots,
      startTime,
      endTime,
      borrower,
    ]
  )

  useEffect(() => {
    setMessageUserEdited(false)
  }, [booking.id])

  useEffect(() => {
    if (!messageUserEdited) {
      setValue('message', autoMessage)
    }
  }, [autoMessage, messageUserEdited, setValue])

  useEffect(() => {
    setValue('id', booking.id)
  }, [booking.id, setValue])

  const loadingButtonState = {
    loadingText: t('pooling.show.booking.summary.button.pending'),
    bgGradient: 'linear(to-l, purple.400, pink.400)',
    color: 'white',
    loading: true,
  }

  const onSubmit = async (data: FieldValues) => {
    if (onApply) {
      onApply({ id: data.id, message: data.message })
      return
    }

    setButtonState(loadingButtonState)

    try {
      const result = await apply({
        variables: { id: data.id, message: data.message },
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

  // Shown as text, not only as a title: touch screens have no hover.
  const disabledReason = submitDisabled
    ? submitDisabledReason
    : !allChecklistCompleted
      ? t('pooling.booking.checklist.booking.incompleteDisabledReason')
      : undefined
  const disabledReasonId = useId()

  return (
    booking?.periods && (
      <Box textAlign="right">
        <Box bg="white" _dark={{ bg: 'gray.900' }} borderRadius="xl" p={4}>
          <form onSubmit={handleSubmit(onSubmit)}>
            <input type="hidden" {...register('id')} />
            <Field
              id="message"
              label={t('pooling.show.booking.summary.message.label', {
                mainOwnerName,
              })}
            >
              <BookingSummaryBorrowerBlock
                isOwner={isOwner}
                borrower={borrower}
                onBorrowerChange={onBorrowerChange}
                material={material}
              />
              <Textarea
                borderColor="gray.300"
                _hover={{
                  borderRadius: 'gray.300',
                }}
                rows={10}
                placeholder={t(
                  'pooling.show.booking.summary.message.placeholder',
                  {
                    ownerGreeting: mainOwnerName?.trim()
                      ? ` ${mainOwnerName.trim()}`
                      : '',
                    me: auth?.user?.firstname,
                  }
                )}
                {...messageField}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => {
                  setMessageUserEdited(true)
                  void onMessageChange(e)
                }}
              />
            </Field>

            <BookingChecklistInlineItems
              items={localChecklist}
              onChange={handleChecklistChange}
            />

            <RainbowButton
              type="submit"
              mt="1rem"
              {...buttonState}
              disabled={
                submitDisabled || buttonState?.loading || !allChecklistCompleted
              }
              aria-describedby={disabledReason ? disabledReasonId : undefined}
            >
              {t('pooling.show.booking.summary.button.apply')}
            </RainbowButton>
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
