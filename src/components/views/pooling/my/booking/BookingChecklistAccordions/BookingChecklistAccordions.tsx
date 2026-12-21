import { useMutation } from '@apollo/client/react'
import { Accordion, Box, Flex, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuCalendarCheck,
  LuCheck,
  LuClipboardList,
  LuTruck,
  LuUndoDot,
} from 'react-icons/lu'

import { GroupAccordionItem } from '@/components/molecules/accordions/GroupAccordionItem'
import {
  CheckByBorrowerReturnChecklistItemDocument,
  ChecklistType,
  CreateChecklistItemFileDocument,
  MyBookingDocument,
  SubmitTextValueChecklistItemDocument,
  ValidateByOwnerReturnChecklistItemDocument,
} from '@/graphql/api/generated'

import {
  type ChecklistItem,
  ChecklistItemRow,
} from '../BookingReturnChecklist/ChecklistItemRow'

type SectionConfig = {
  type: ChecklistType
  titleKey: string
  summaryKey: string
  icon: React.ReactElement
  colorScheme: string
}

const SECTIONS: SectionConfig[] = [
  {
    type: ChecklistType.Booking,
    titleKey: 'pooling.booking.checklist.booking.title',
    summaryKey: 'pooling.booking.checklist.booking.summary',
    icon: <LuCalendarCheck size={16} />,
    colorScheme: 'blue',
  },
  {
    type: ChecklistType.Pickup,
    titleKey: 'pooling.booking.checklist.pickup.title',
    summaryKey: 'pooling.booking.checklist.pickup.summary',
    icon: <LuTruck size={16} />,
    colorScheme: 'teal',
  },
  {
    type: ChecklistType.Return,
    titleKey: 'pooling.booking.checklist.return.title',
    summaryKey: 'pooling.booking.checklist.return.summary',
    icon: <LuUndoDot size={16} />,
    colorScheme: 'orange',
  },
]

type Props = {
  bookingId: string
  items: ChecklistItem[]
  isOwner: boolean
  gridLayout?: boolean
}

function useSectionProgress(items: ChecklistItem[]) {
  const total = items.length
  // Tous validés par l'owner
  const allValidated = total > 0 && items.every((i) => i.validatedByOwner)
  // Required items
  const requiredItems = items.filter((i) => i.required)
  const requiredTotal = requiredItems.length
  const requiredChecked = requiredItems.filter(
    (i) => i.checkedByBorrower || i.validatedByOwner
  ).length
  // Complet = tous les required sont faits (optionnels ignorés)
  const allRequiredChecked =
    requiredTotal === 0 || requiredChecked === requiredTotal

  return {
    total,
    requiredTotal,
    requiredChecked,
    allRequiredChecked,
    allValidated,
  }
}

function SectionSummary({ items }: { items: ChecklistItem[] }) {
  const {
    total,
    requiredTotal,
    requiredChecked,
    allRequiredChecked,
    allValidated,
  } = useSectionProgress(items)

  if (total === 0) return null

  const checkedCount = items.filter(
    (i) => i.checkedByBorrower || i.validatedByOwner
  ).length

  const color = allValidated
    ? { base: 'blue.600', _dark: 'blue.400' }
    : allRequiredChecked
      ? { base: 'green.600', _dark: 'green.400' }
      : { base: 'fg.muted', _dark: 'gray.400' }

  return (
    <Flex
      align="center"
      gap={1}
      color={color}
      fontSize="xs"
      fontWeight="medium"
    >
      {(allRequiredChecked || allValidated) && <LuCheck size={12} />}
      {checkedCount}/{total}
    </Flex>
  )
}

export function BookingChecklistAccordions({
  bookingId,
  items,
  isOwner,
  gridLayout = false,
}: Props) {
  const { t } = useTranslation()

  const [checkByBorrower] = useMutation(
    CheckByBorrowerReturnChecklistItemDocument
  )
  const [validateByOwner] = useMutation(
    ValidateByOwnerReturnChecklistItemDocument
  )
  const [submitTextValue] = useMutation(SubmitTextValueChecklistItemDocument)
  const [createFile] = useMutation(CreateChecklistItemFileDocument, {
    refetchQueries: [
      { query: MyBookingDocument, variables: { id: bookingId } },
    ],
  })

  // Toujours éditable : canCheck=true pour l'emprunteur, canValidate=isOwner
  const canCheck = !isOwner
  const canValidate = isOwner

  const sorted = [...items].sort((a, b) => a.position - b.position)

  const handleToggle = (item: ChecklistItem) => {
    if (canCheck) {
      void checkByBorrower({
        variables: { id: item.id, checked: !item.checkedByBorrower },
        optimisticResponse: {
          checkByBorrowerMaterialBookingReturnChecklistItem: {
            materialBookingReturnChecklistItem: {
              __typename: 'MaterialBookingReturnChecklistItem',
              id: item.id,
              checkedByBorrower: !item.checkedByBorrower,
              validatedByOwner: item.validatedByOwner,
            },
          },
        },
      })
    } else if (canValidate) {
      void validateByOwner({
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
      })
    }
  }

  const handleSubmitText = (item: ChecklistItem, textValue: string) => {
    void submitTextValue({
      variables: { id: item.id, textValue },
      optimisticResponse: {
        submitTextValueMaterialBookingReturnChecklistItem: {
          materialBookingReturnChecklistItem: {
            __typename: 'MaterialBookingReturnChecklistItem',
            id: item.id,
            checkedByBorrower: true,
            validatedByOwner: item.validatedByOwner,
            textValue,
          },
        },
      },
    })
  }

  const handleUploadFile = async (item: ChecklistItem, file: File) => {
    await createFile({
      variables: { checklistItem: item.id, file },
    })
  }

  // Sections avec items triés par type — on n'affiche que les sections non vides
  const sections = SECTIONS.map((section) => ({
    ...section,
    items: sorted.filter(
      (item) => (item.checklistType ?? ChecklistType.Return) === section.type
    ),
  })).filter((s) => s.items.length > 0)

  // Si aucune section n'a d'items, on n'affiche rien
  if (sections.length === 0) return null

  // Default: tous les accordions non vides ouverts
  const defaultOpen = sections.map((s) => s.type)

  const gridProps = gridLayout
    ? {
        display: 'grid' as const,
        gridTemplateColumns: { base: '1fr', md: 'repeat(3, 1fr)' },
        gap: 4,
        alignItems: 'start' as const,
      }
    : {}

  return (
    <Box>
      <Accordion.Root
        multiple
        defaultValue={defaultOpen}
        variant="plain"
        {...gridProps}
      >
        {sections.map((section) => (
          <GroupAccordionItem
            key={section.type}
            value={section.type}
            icon={section.icon}
            colorScheme={section.colorScheme}
            title={t(section.titleKey)}
            summary={<SectionSummary items={section.items} />}
            mb={gridLayout ? 0 : 3}
          >
            <Box display="flex" flexDirection="column" gap={3}>
              {section.items.map((item, index) => (
                <ChecklistItemRow
                  key={item.id}
                  index={index}
                  item={item}
                  canCheck={canCheck}
                  canValidate={canValidate}
                  onToggle={() => handleToggle(item)}
                  onSubmitText={(text) => handleSubmitText(item, text)}
                  onUploadFile={(file) => handleUploadFile(item, file)}
                  borderColorDefault="gray.200"
                />
              ))}
            </Box>
          </GroupAccordionItem>
        ))}
      </Accordion.Root>
    </Box>
  )
}
