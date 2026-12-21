import { useApolloClient, useMutation } from '@apollo/client/react'
import { Card, Flex, HStack, Input, InputGroup } from '@chakra-ui/react'
import { datePeriodText } from '@utils/datePeriodText'
import { moneyFormat } from '@utils/money'
import { priceText } from '@utils/priceText'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaPaperPlane } from 'react-icons/fa'
import { FiEdit3, FiX } from 'react-icons/fi'
import { toast } from 'react-toastify'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { useAuth } from '@/auth/useAuth'
import { ExpandingOnFocusButton } from '@/components/atoms/Button/ExpandingOnFocusButton'
import { useColorModeValue } from '@/components/ui/color-mode'
import { StatLabel, StatRoot, StatValueText } from '@/components/ui/stat'
import { UpdatePriceMaterialBookingDocument } from '@/graphql/api/generated'

export const BookingPriceStatContent = ({
  price,
  periods,
  funnyZero = false,
  bookingId,
  bookingStatus,
  priceInEuros,
  side,
}: {
  price: number
  periods: {
    id: string
    endDate: string
    startDate: string
  }[]
  funnyZero?: boolean
  bookingId?: string
  bookingStatus?: string
  priceInEuros?: number
  side?: 'owner' | 'applicant'
}) => {
  const { t, i18n } = useTranslation()
  const auth = useAuth()
  const client = useApolloClient()

  const [updatePrice] = useMutation(UpdatePriceMaterialBookingDocument, {
    update() {
      refetchActiveApolloQueries(client)
    },
  })

  const [isEditingPrice, setIsEditingPrice] = useState(false)
  const [newPrice, setNewPrice] = useState<string>('')

  const handleEditPrice = useCallback(() => {
    if (priceInEuros !== undefined && priceInEuros !== null) {
      // priceInEuros is already in euros
      setNewPrice(priceInEuros.toString())
    } else if (price) {
      // Fallback: convert price from cents to euros
      setNewPrice((price / 100).toString())
    }
    setIsEditingPrice(true)
  }, [priceInEuros, price])

  const handleCancelEditPrice = useCallback(() => {
    setIsEditingPrice(false)
    setNewPrice('')
  }, [])

  const handleSubmitPrice = useCallback(async () => {
    if (!bookingId || !newPrice) return

    const priceInEurosValue = parseFloat(newPrice)
    if (isNaN(priceInEurosValue) || priceInEurosValue < 0) {
      toast.error(t('toasts:pooling.booking.updatePrice.invalidPrice'))
      return
    }

    try {
      const result = await updatePrice({
        variables: {
          input: {
            id: bookingId,
            priceInEuros: priceInEurosValue,
          },
        },
      })

      if (result.data?.updatePriceMaterialBooking?.materialBooking) {
        toast.success(t('toasts:pooling.booking.updatePrice.success'))
        setIsEditingPrice(false)
        setNewPrice('')
      } else {
        toast.error(t('toasts:pooling.booking.updatePrice.error'))
      }
    } catch (error) {
      toast.error(t('toasts:pooling.booking.updatePrice.error'))
    }
  }, [bookingId, newPrice, updatePrice, t])

  // A better price lowers the price: nothing to lower on a free booking.
  const canProposeNewPrice =
    side === 'owner' &&
    bookingId &&
    price > 0 &&
    (bookingStatus === 'pending' || bookingStatus === 'counter_proposal')

  return (
    <StatRoot>
      <StatLabel>
        <ul>
          {periods.map(({ endDate, startDate, id }) => (
            <li key={`period-${id}`}>
              {datePeriodText(startDate, endDate, t, i18n.language)}
            </li>
          ))}
        </ul>
      </StatLabel>
      {canProposeNewPrice && isEditingPrice ? (
        <Flex gap={2} align="center" mt={2}>
          <InputGroup flex="1" endElement="€">
            <Input
              type="number"
              step="0.5"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder={t(
                'pooling.booking.counterProposal.pricePlaceholder'
              )}
              size="sm"
              autoFocus
            />
          </InputGroup>
          <HStack gap={1}>
            <ExpandingOnFocusButton
              onClick={handleSubmitPrice}
              colorPalette="brand"
              label={t('global:send')}
              icon={<FaPaperPlane />}
              size="sm"
            />
            <ExpandingOnFocusButton
              onClick={handleCancelEditPrice}
              colorPalette="gray"
              label={t('global:cancel')}
              icon={<FiX />}
              size="sm"
            />
          </HStack>
        </Flex>
      ) : (
        <Flex justify="space-between" align="center" gap={2}>
          <StatValueText>
            {(price &&
              price !== 0 &&
              t('pooling.show.booking.summary.periodItem.price', {
                price: moneyFormat(price / 100, i18n.language),
              })) ||
              priceText(price / 100, auth.user, t, funnyZero)}
          </StatValueText>
          {canProposeNewPrice && (
            <ExpandingOnFocusButton
              onClick={handleEditPrice}
              colorPalette="brand"
              label={t('pooling.booking.counterProposal.proposeNewPrice')}
              icon={<FiEdit3 />}
              size="sm"
              customSize={{ initial: '50px', expanded: '250px' }}
            />
          )}
        </Flex>
      )}
    </StatRoot>
  )
}

export const BookingPriceStat = ({
  price,
  periods,
  funnyZero = false,
  bookingId,
  bookingStatus,
  priceInEuros,
  side,
}: {
  price: number
  periods: {
    id: string
    endDate: string
    startDate: string
  }[]
  funnyZero?: boolean
  bookingId?: string
  bookingStatus?: string
  priceInEuros?: number
  side?: 'owner' | 'applicant'
}) => {
  const bgAccent = useColorModeValue('gray.100', 'gray.800')

  return (
    <Card.Root bg={bgAccent} borderRadius="2xl">
      <Card.Body>
        <BookingPriceStatContent
          price={price}
          periods={periods}
          funnyZero={funnyZero}
          bookingId={bookingId}
          bookingStatus={bookingStatus}
          priceInEuros={priceInEuros}
          side={side}
        />
      </Card.Body>
    </Card.Root>
  )
}
