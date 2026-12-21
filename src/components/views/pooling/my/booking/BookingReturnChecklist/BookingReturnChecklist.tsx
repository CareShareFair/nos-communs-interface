import { useMutation } from '@apollo/client/react'
import { Box, Flex, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import {
  LuCalendarCheck,
  LuClipboardList,
  LuTruck,
  LuUndoDot,
} from 'react-icons/lu'

import { H3 } from '@/components/atoms/Heading'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  CheckByBorrowerReturnChecklistItemDocument,
  ChecklistType,
  CreateChecklistItemFileDocument,
  MyBookingDocument,
  SubmitTextValueChecklistItemDocument,
  ValidateByOwnerReturnChecklistItemDocument,
} from '@/graphql/api/generated'

import { type ChecklistItem, ChecklistItemRow } from './ChecklistItemRow'

type Props = {
  bookingId: string
  items: ChecklistItem[]
  isOwner: boolean
  bookingStatus: string
}

type SectionConfig = {
  type: ChecklistType
  titleKey: string
  icon: React.ReactElement
  color: string
}

const SECTIONS: SectionConfig[] = [
  {
    type: ChecklistType.Booking,
    titleKey: 'pooling.booking.checklist.booking.title',
    icon: <LuCalendarCheck size={16} />,
    color: 'blue.500',
  },
  {
    type: ChecklistType.Pickup,
    titleKey: 'pooling.booking.checklist.pickup.title',
    icon: <LuTruck size={16} />,
    color: 'teal.500',
  },
  {
    type: ChecklistType.Return,
    titleKey: 'pooling.booking.checklist.return.title',
    icon: <LuUndoDot size={16} />,
    color: 'orange.500',
  },
]

export function BookingReturnChecklist({
  bookingId,
  items,
  isOwner,
  bookingStatus,
}: Props) {
  const { t } = useTranslation()
  const borderColor = useColorModeValue('gray.200', 'gray.700')
  const bgCard = useColorModeValue('white', 'gray.800')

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

  const isApplicant = !isOwner
  const canCheck = isApplicant && bookingStatus === 'confirmed'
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

  const activeSections = SECTIONS.filter((section) =>
    sorted.some(
      (item) => (item.checklistType ?? ChecklistType.Return) === section.type
    )
  )

  const hasMultipleSections = activeSections.length > 1

  return (
    <Box
      borderWidth="1px"
      borderColor={borderColor}
      borderRadius="2xl"
      bg={bgCard}
      p={5}
    >
      <Flex align="center" gap={2} mb={4}>
        <Box color="orange.500">
          <LuClipboardList size={18} />
        </Box>
        <H3 m={0} fontSize="md">
          {t('pooling.booking.checklist.title')}
        </H3>
      </Flex>

      <Stack gap={hasMultipleSections ? 5 : 2}>
        {activeSections.map((section) => {
          const sectionItems = sorted.filter(
            (item) =>
              (item.checklistType ?? ChecklistType.Return) === section.type
          )
          return (
            <Box key={section.type}>
              {hasMultipleSections && (
                <Flex align="center" gap={1.5} mb={2} color={section.color}>
                  {section.icon}
                  <H3
                    m={0}
                    fontSize="sm"
                    fontWeight="semibold"
                    color={section.color}
                  >
                    {t(section.titleKey)}
                  </H3>
                </Flex>
              )}
              <Stack gap={2}>
                {sectionItems.map((item) => (
                  <ChecklistItemRow
                    key={item.id}
                    item={item}
                    canCheck={canCheck}
                    canValidate={canValidate}
                    onToggle={() => handleToggle(item)}
                    onSubmitText={(text) => handleSubmitText(item, text)}
                    onUploadFile={(file) => handleUploadFile(item, file)}
                    borderColorDefault={borderColor}
                  />
                ))}
              </Stack>
            </Box>
          )
        })}
      </Stack>
    </Box>
  )
}
