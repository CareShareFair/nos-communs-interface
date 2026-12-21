import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useApolloClient, useMutation } from '@apollo/client/react'
import { HStack, Icon, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuPackageCheck } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { Button } from '@/components/ui/button'
import { UndoPickUpMaterialBookingDocument } from '@/graphql/api/generated'

type Props = {
  bookingId: string
  status: string
  pickedUpAt?: string | null
  pickedUpByName?: string | null
  isOwner: boolean
  locale: string
}

/**
 * When the material left: "Matériel remis le 4 juil. par Leny". The lender can take back a
 * handover recorded by mistake while the booking runs.
 */
export const BookingPickUpNote = ({
  bookingId,
  status,
  pickedUpAt,
  pickedUpByName,
  isOwner,
  locale,
}: Props) => {
  const { t } = useTranslation()
  const client = useApolloClient()
  const [undoPickUp, { loading }] = useMutation(
    UndoPickUpMaterialBookingDocument,
    {
      update() {
        refetchActiveApolloQueries(client)
      },
    }
  )

  if (!pickedUpAt) {
    return null
  }

  const date = new Date(pickedUpAt).toLocaleString(locale, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

  const onUndo = async () => {
    try {
      await undoPickUp({ variables: { id: bookingId } })
      toast.success(t('toasts:pooling.booking.pickUp.undone'))
    } catch (error: unknown) {
      const code = CombinedGraphQLErrors.is(error)
        ? error.errors[0]?.message
        : undefined
      toast.error(
        code === 'BOOKING_NOT_PICKED_UP'
          ? t('toasts:pooling.booking.pickUp.errors.BOOKING_NOT_PICKED_UP')
          : t('toasts:pooling.booking.pickUp.undoError')
      )
    }
  }

  return (
    <HStack mt={3} gap={2} wrap="wrap" fontSize="sm" color="fg.muted">
      <Icon as={LuPackageCheck} color="green.500" aria-hidden />
      <Text>
        {pickedUpByName
          ? t('pooling.booking.pickUp.doneBy', { date, name: pickedUpByName })
          : t('pooling.booking.pickUp.done', { date })}
      </Text>
      {isOwner && status === 'confirmed' ? (
        <Button
          variant="ghost"
          size="xs"
          colorPalette="gray"
          loading={loading}
          onClick={() => void onUndo()}
        >
          {t('pooling.booking.pickUp.undo')}
        </Button>
      ) : null}
    </HStack>
  )
}
