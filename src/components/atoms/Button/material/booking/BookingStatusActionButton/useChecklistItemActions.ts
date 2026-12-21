import { useMutation } from '@apollo/client/react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import type { ChecklistItem } from '@/components/views/pooling/my/booking/BookingReturnChecklist/ChecklistItemRow'
import {
  CreateChecklistItemFileDocument,
  MaterialBookingDocument,
  SubmitTextValueChecklistItemDocument,
  ValidateByOwnerReturnChecklistItemDocument,
} from '@/graphql/api/generated'

/** The lender's hand on a checklist item: validate it, give its text, attach its file. */
export function useChecklistItemActions(bookingId: string) {
  const { t } = useTranslation()
  // A refused change (e.g. a right the API does not give) must not fail silently.
  const failed = () =>
    toast.error(t('toasts:pooling.booking.checklist.saveError'))
  const [validateItem] = useMutation(ValidateByOwnerReturnChecklistItemDocument)
  const [submitTextValue] = useMutation(SubmitTextValueChecklistItemDocument)
  const [createFile] = useMutation(CreateChecklistItemFileDocument)

  const toggleValidate = (item: ChecklistItem) => {
    void validateItem({
      variables: { id: item.id, validated: !item.validatedByOwner },
      optimisticResponse: {
        validateByOwnerMaterialBookingReturnChecklistItem: {
          materialBookingReturnChecklistItem: {
            __typename: 'MaterialBookingReturnChecklistItem',
            id: item.id,
            checkedByBorrower: item.checkedByBorrower,
            validatedByOwner: !item.validatedByOwner,
          },
        },
      },
    }).catch(failed)
  }

  const submitText = (item: ChecklistItem, textValue: string) => {
    void submitTextValue({
      variables: { id: item.id, textValue },
      optimisticResponse: {
        submitTextValueMaterialBookingReturnChecklistItem: {
          materialBookingReturnChecklistItem: {
            __typename: 'MaterialBookingReturnChecklistItem',
            id: item.id,
            checkedByBorrower: item.checkedByBorrower,
            validatedByOwner: item.validatedByOwner,
            textValue,
          },
        },
      },
    }).catch(failed)
  }

  const uploadFile = async (item: ChecklistItem, file: File) => {
    await createFile({
      variables: { checklistItem: item.id, file },
      refetchQueries: [
        { query: MaterialBookingDocument, variables: { id: bookingId } },
      ],
    }).catch(failed)
  }

  return { toggleValidate, submitText, uploadFile }
}
