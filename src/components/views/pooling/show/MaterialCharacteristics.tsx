import { Box, Heading, Table } from '@chakra-ui/react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'

import {
  formatCustomFieldValue,
  parseCustomFields,
} from '@/components/molecules/Form/Pooling/Material/CustomFieldsMaterialForm/customFieldsUtils'

import { MaterialVariantAxisValues } from './variants/MaterialVariantAxisValues'
import type { VariantAxisView } from './variants/materialVariantsUtils'

type Props = {
  reference?: string | null
  customFields: unknown
  /** Variant axes: one row each, listing the values as tags. */
  axes?: VariantAxisView[]
}

/**
 * "Caractéristiques" table of the public listing (COM-247): one row per
 * variant axis first (the options to choose from), then the reference and the
 * owner's custom fields. Empty values are left out.
 */
export function MaterialCharacteristics({
  reference,
  customFields,
  axes = [],
}: Props) {
  const { t, i18n } = useTranslation()
  const idPrefix = useId()

  const rows: {
    key: string
    label: string
    value: React.ReactNode
    /** Id of the label cell, when the value refers to it. */
    labelId?: string
  }[] = [
    ...axes.map((axis) => {
      const labelId = `${idPrefix}-axis-${axis.id}`
      return {
        key: `axis-${axis.id}`,
        label: axis.name,
        labelId,
        value: <MaterialVariantAxisValues axis={axis} labelledBy={labelId} />,
      }
    }),
    ...(reference
      ? [
          {
            key: 'reference',
            label: t('pooling.show.characteristics.reference'),
            value: reference,
          },
        ]
      : []),
    ...parseCustomFields(customFields)
      .filter((field) => field.value !== '')
      .map((field) => ({
        key: `field-${field.label}`,
        label: field.label,
        value: formatCustomFieldValue(field, {
          locale: i18n.language,
          yes: t('pooling.show.characteristics.yes'),
          no: t('pooling.show.characteristics.no'),
        }),
      })),
  ]

  if (rows.length === 0) return null

  return (
    <Box mt={6} whiteSpace="normal">
      <Heading as="h2" size="md" mb={3}>
        {t('pooling.show.characteristics.title')}
      </Heading>
      <Table.Root size="sm" variant="outline" striped>
        <Table.Body>
          {rows.map((row) => (
            <Table.Row key={row.key}>
              <Table.Cell
                id={row.labelId}
                fontWeight="medium"
                color="fg.muted"
                w="40%"
              >
                {row.label}
              </Table.Cell>
              <Table.Cell>{row.value}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Box>
  )
}
