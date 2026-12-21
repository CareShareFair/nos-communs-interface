import { HStack, Input, Stack } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'

import { CUSTOM_FIELD_TYPES, type CustomFieldType } from './customFieldsUtils'

type Props = {
  isLabelTaken: (label: string) => boolean
  onAdd: (label: string, type: CustomFieldType) => void
  onCancel: () => void
}

export function NewCustomFieldForm({ isLabelTaken, onAdd, onCancel }: Props) {
  const { t } = useTranslation()
  const [label, setLabel] = useState('')
  const [type, setType] = useState<CustomFieldType>('text')

  const trimmed = label.trim()
  const taken = trimmed !== '' && isLabelTaken(trimmed)

  const submit = () => {
    if (trimmed === '' || taken) return
    onAdd(trimmed, type)
  }

  return (
    <Stack
      gap={3}
      p={4}
      borderWidth="1px"
      borderStyle="dashed"
      borderRadius="lg"
    >
      <HStack gap={3} align="flex-start" flexWrap="wrap">
        <Field
          flex="2"
          minW="12rem"
          label={t('pooling.form.customFields.new.label')}
          invalid={taken}
          errorText={t('pooling.form.customFields.new.taken')}
        >
          <Input
            size="sm"
            autoFocus
            value={label}
            maxLength={80}
            placeholder={t('pooling.form.customFields.new.placeholder')}
            onChange={(event) => setLabel(event.target.value)}
            onKeyDown={(event) => {
              // Enter must not submit the whole material form.
              if (event.key === 'Enter') {
                event.preventDefault()
                submit()
              }
            }}
          />
        </Field>
        <Field
          flex="1"
          minW="9rem"
          label={t('pooling.form.customFields.new.type')}
        >
          <NativeSelectRoot size="sm">
            <NativeSelectField
              value={type}
              onChange={(event) =>
                setType(event.target.value as CustomFieldType)
              }
              items={CUSTOM_FIELD_TYPES.map((value) => ({
                value,
                label: t(`pooling.form.customFields.types.${value}`),
              }))}
            />
          </NativeSelectRoot>
        </Field>
      </HStack>
      <HStack justify="flex-end" gap={2}>
        <Button variant="ghost" size="sm" onClick={onCancel}>
          {t('global:cancel')}
        </Button>
        <Button size="sm" onClick={submit} disabled={trimmed === '' || taken}>
          {t('pooling.form.customFields.new.submit')}
        </Button>
      </HStack>
    </Stack>
  )
}
