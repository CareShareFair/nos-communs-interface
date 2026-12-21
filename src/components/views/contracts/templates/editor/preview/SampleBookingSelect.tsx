import { createListCollection } from '@chakra-ui/react'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { Field } from '@/components/ui/field'
import {
  SelectContent,
  SelectItem,
  SelectRoot,
  SelectTrigger,
  SelectValueText,
} from '@/components/ui/select'

export const SAMPLE_KEYS = [
  'contract_insurance_deposit',
  'contract_minimal',
  'report',
] as const

/** "Réservation d'exemple": the three fictitious bookings the back renders previews with. */
export const SampleBookingSelect = ({
  value,
  onChange,
}: {
  value: string
  onChange: (key: string) => void
}) => {
  const { t } = useTranslation()
  const collection = useMemo(
    () =>
      createListCollection({
        items: SAMPLE_KEYS.map((key) => ({
          value: key,
          label: t(`contracts.templates.editor.preview.samples.${key}`),
        })),
      }),
    [t]
  )

  return (
    <Field label={t('contracts.templates.editor.preview.sample')}>
      <SelectRoot
        collection={collection}
        value={[value]}
        onValueChange={(event) => {
          const next = event.value[0]
          if (next) onChange(next)
        }}
        size="sm"
      >
        <SelectTrigger>
          <SelectValueText />
        </SelectTrigger>
        <SelectContent portalled>
          {collection.items.map((item) => (
            <SelectItem item={item} key={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </SelectRoot>
    </Field>
  )
}
