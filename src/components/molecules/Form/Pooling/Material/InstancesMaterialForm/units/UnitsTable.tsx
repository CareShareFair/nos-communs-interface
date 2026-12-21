import { Box, Flex, Input, Table, Text } from '@chakra-ui/react'
import { FieldArrayWithId, useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaPlus } from 'react-icons/fa'
import { LuPackage } from 'react-icons/lu'

import { Button } from '@/components/ui/button'

import { EditMaterialFormFormValues, MaterialInstanceDraft } from '../../types'
import { stockableAxes } from '../variants/variantStockUtils'
import { UnitRow } from './UnitRow'

/**
 * Narrowest legible table: below it the inline selects truncate their values
 * ("Jau…"), so the table scrolls sideways in a narrower column instead.
 */
const MIN_TABLE_WIDTH = 360
const MIN_AXIS_COLUMN_WIDTH = 100

interface UnitsTableProps {
  fields: FieldArrayWithId<EditMaterialFormFormValues, 'instancesDraft', 'id'>[]
  instances: MaterialInstanceDraft[]
  addCount: number
  onAddCountChange: (value: number) => void
  onAddInstances: (count: number) => void
  onMenuAction: (index: number, key: string) => void
}

export const UnitsTable = ({
  fields,
  instances,
  addCount,
  onAddCountChange,
  onAddInstances,
  onMenuAction,
}: UnitsTableProps) => {
  const { t } = useTranslation()
  const { watch } = useFormContext<EditMaterialFormFormValues>()
  const axes = stockableAxes(watch('variantAxes') ?? [])
  const columnCount = 4 + axes.length

  return (
    // Inline-size containment: the table's minimum width scrolls inside this
    // box instead of widening the form's column.
    <Box
      maxH="700px"
      overflow="auto"
      containerType="inline-size"
      borderRadius="lg"
      borderWidth="1px"
    >
      <Table.Root
        size="sm"
        variant="outline"
        minW={`${MIN_TABLE_WIDTH + axes.length * MIN_AXIS_COLUMN_WIDTH}px`}
      >
        <Table.Header
          position="sticky"
          top={0}
          zIndex={1}
          bg="bg.subtle"
          shadow="sm"
        >
          <Table.Row bg="bg.subtle">
            <Table.ColumnHeader w="50px" textAlign="center">
              #
            </Table.ColumnHeader>
            <Table.ColumnHeader>
              {t('pooling.form.options.instances.serialNumber')}
            </Table.ColumnHeader>
            {axes.map((axis) => (
              <Table.ColumnHeader key={axis.axisId ?? axis.name} w="140px">
                {axis.name}
              </Table.ColumnHeader>
            ))}
            <Table.ColumnHeader w="140px">
              {t('pooling.form.options.instances.status')}
            </Table.ColumnHeader>
            <Table.ColumnHeader w="50px" />
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {fields.length === 0 ? (
            <Table.Row>
              <Table.Cell
                colSpan={columnCount}
                py={8}
                textAlign="center"
                color="fg.muted"
              >
                <Flex
                  justify="center"
                  align="center"
                  direction="column"
                  gap={2}
                >
                  <LuPackage size={24} />
                  <Text fontSize="sm">
                    {t('pooling.form.options.instances.emptyState')}
                  </Text>
                </Flex>
              </Table.Cell>
            </Table.Row>
          ) : (
            fields.map((field, index) => (
              <UnitRow
                key={field.id}
                index={index}
                node={instances[index]}
                axes={axes}
                onMenuAction={onMenuAction}
              />
            ))
          )}
        </Table.Body>
        <Table.Footer
          position="sticky"
          bottom={0}
          zIndex={1}
          bg="bg.subtle"
          shadow="sm"
        >
          <Table.Row bg="bg.subtle" borderTopWidth="1px">
            <Table.Cell colSpan={columnCount} py={2}>
              <Flex gap={2} align="center" wrap="wrap">
                <Input
                  type="number"
                  size="sm"
                  w="80px"
                  min={1}
                  max={100}
                  value={addCount}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10)
                    onAddCountChange(
                      !Number.isNaN(v) && v >= 1 ? Math.min(100, v) : 1
                    )
                  }}
                  aria-label={t('pooling.form.options.instances.addCountLabel')}
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onAddInstances(addCount)}
                >
                  <FaPlus />
                  {t('pooling.form.options.instances.addCount', {
                    count: addCount,
                  })}
                </Button>
              </Flex>
            </Table.Cell>
          </Table.Row>
        </Table.Footer>
      </Table.Root>
    </Box>
  )
}
