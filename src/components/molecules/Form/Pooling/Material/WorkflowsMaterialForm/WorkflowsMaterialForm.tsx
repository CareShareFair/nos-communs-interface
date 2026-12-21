import { Accordion, Box, Flex, Grid, GridItem, Text } from '@chakra-ui/react'
import { useFieldArray, useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import {
  LuCalendarCheck,
  LuCopyCheck,
  LuListChecks,
  LuTruck,
  LuUndoDot,
} from 'react-icons/lu'

import { H2, H3 } from '@/components/atoms/Heading'
import { GroupAccordionItem } from '@/components/molecules/accordions'

import { ChecklistType, type EditMaterialFormFormValues } from '../types'
import { ChecklistSection } from './ChecklistSection'

type Props = {
  material?: { id: string }
}

export function WorkflowsMaterialForm(_props: Props) {
  const { t } = useTranslation()
  const { control } = useFormContext<EditMaterialFormFormValues>()
  const { fields, append, remove, move } = useFieldArray<
    EditMaterialFormFormValues,
    'checklistRequirements'
  >({ name: 'checklistRequirements', control })

  const countFor = (type: ChecklistType) =>
    fields.filter((f) => f.checklistType === type).length

  const summaryFor = (type: ChecklistType) => {
    const n = countFor(type)
    if (n === 0) return undefined
    return t('pooling.form.workflows.checklist.itemCount', { count: n })
  }

  return (
    <Box>
      <Box mb={8}>
        <H2 fontSize="3xl">{t('pooling.form.workflows.pageTitle')}</H2>
        <Text color="fg.muted">
          {t('pooling.form.workflows.pageDescription')}
        </Text>
      </Box>

      <Grid
        templateColumns={{ base: '1fr', md: '1fr 1fr' }}
        gap={{ base: 2, md: 4 }}
      >
        <GridItem>
          <Flex mt={4} mb={4} gap={2} direction="column">
            <H3 fontSize="1xl">
              {t('pooling.form.workflows.checklist.sectionTitle')}
            </H3>
            <Flex align="center" gap={2}>
              <Box
                color="green.400"
                bg="green.100"
                border="1px solid"
                borderColor="green.300"
                _dark={{
                  bg: 'green.700',
                  color: 'green.400',
                  borderColor: 'green.600',
                  borderWidth: '0px',
                }}
                p={2}
                borderRadius="md"
                mt={1}
              >
                <LuListChecks size={20} />
              </Box>
              <Text color="fg.muted" fontSize="sm">
                {t('pooling.form.workflows.checklist.sectionDescription')}
              </Text>
            </Flex>
          </Flex>
          <Accordion.Root
            multiple
            defaultValue={['booking', 'pickup', 'return']}
            variant="plain"
          >
            <GroupAccordionItem
              value="booking"
              icon={<LuCalendarCheck size={20} />}
              colorScheme="blue"
              title={t('pooling.form.workflows.checklist.booking.title')}
              summary={summaryFor(ChecklistType.Booking)}
            >
              <ChecklistSection
                checklistType={ChecklistType.Booking}
                globalFields={fields}
                onMove={move}
                onRemove={remove}
                onAppend={append}
              />
            </GroupAccordionItem>

            <GroupAccordionItem
              value="pickup"
              icon={<LuTruck size={20} />}
              colorScheme="teal"
              title={t('pooling.form.workflows.checklist.pickup.title')}
              summary={summaryFor(ChecklistType.Pickup)}
            >
              <ChecklistSection
                checklistType={ChecklistType.Pickup}
                globalFields={fields}
                onMove={move}
                onRemove={remove}
                onAppend={append}
              />
            </GroupAccordionItem>

            <GroupAccordionItem
              value="return"
              icon={<LuUndoDot size={20} />}
              colorScheme="orange"
              title={t('pooling.form.workflows.checklist.return.title')}
              summary={summaryFor(ChecklistType.Return)}
              mb={0}
            >
              <ChecklistSection
                checklistType={ChecklistType.Return}
                globalFields={fields}
                onMove={move}
                onRemove={remove}
                onAppend={append}
              />
            </GroupAccordionItem>
          </Accordion.Root>
        </GridItem>
      </Grid>
    </Box>
  )
}
