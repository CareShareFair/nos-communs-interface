import { useMutation, useQuery } from '@apollo/client/react'
import { useEffect, useState } from 'react'

import {
  BookingSummaryRequirementsDocument,
  CheckByBorrowerReturnChecklistItemDocument,
  ChecklistItemType,
  ChecklistType,
  CreateChecklistItemFileDocument,
  SubmitTextValueChecklistItemDocument,
} from '@/graphql/api/generated'

import {
  isLocalItemCompleted,
  type LocalChecklistItemState,
} from './BookingChecklistInlineItems'

/**
 * The material's booking checklist, filled locally before the request is sent,
 * then saved on the booking's own checklist items once it is.
 */
export function useBookingSummaryChecklist(materialId: string) {
  const [checkByBorrower] = useMutation(
    CheckByBorrowerReturnChecklistItemDocument
  )
  const [submitTextValue] = useMutation(SubmitTextValueChecklistItemDocument)
  const [createFile] = useMutation(CreateChecklistItemFileDocument)

  const { data: requirementsData } = useQuery(
    BookingSummaryRequirementsDocument,
    {
      variables: { id: materialId },
      skip: !materialId,
      fetchPolicy: 'cache-and-network',
    }
  )

  const [localChecklist, setLocalChecklist] = useState<
    LocalChecklistItemState[]
  >([])

  useEffect(() => {
    const reqs = (requirementsData?.material?.returnRequirements?.edges ?? [])
      .map((edge) => edge?.node)
      .filter(
        (node): node is NonNullable<typeof node> =>
          node != null && node.checklistType === ChecklistType.Booking
      )
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))

    setLocalChecklist(
      reqs.map((req) => ({
        requirementId: req.id,
        label: req.label,
        description: req.description,
        itemType: req.itemType ?? ChecklistItemType.Checkbox,
        position: req.position ?? 0,
        checked: false,
        textValue: '',
        files: [],
        required: req.required ?? true,
      }))
    )
  }, [requirementsData])

  const allChecklistCompleted =
    localChecklist.length === 0 || localChecklist.every(isLocalItemCompleted)

  const handleChecklistChange = (
    index: number,
    updated: Partial<LocalChecklistItemState>
  ) => {
    setLocalChecklist((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...updated } : item))
    )
  }

  const saveChecklistData = async (
    serverItems: Array<{
      id: string
      checklistType?: string | null
      itemType?: string | null
      position?: number | null
    }>
  ) => {
    const bookingItems = serverItems
      .filter((i) => i.checklistType === ChecklistType.Booking)
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))

    for (let i = 0; i < localChecklist.length; i++) {
      const local = localChecklist[i]
      const server = bookingItems[i]
      if (!server) continue

      if (local.itemType === ChecklistItemType.Checkbox && local.checked) {
        await checkByBorrower({
          variables: { id: server.id, checked: true },
        })
      } else if (
        local.itemType === ChecklistItemType.Text &&
        local.textValue.trim()
      ) {
        await submitTextValue({
          variables: { id: server.id, textValue: local.textValue.trim() },
        })
      } else if (
        local.itemType === ChecklistItemType.File &&
        local.files.length > 0
      ) {
        for (const file of local.files) {
          await createFile({
            variables: { checklistItem: server.id, file },
          })
        }
      }
    }
  }

  return {
    localChecklist,
    allChecklistCompleted,
    handleChecklistChange,
    saveChecklistData,
  }
}
