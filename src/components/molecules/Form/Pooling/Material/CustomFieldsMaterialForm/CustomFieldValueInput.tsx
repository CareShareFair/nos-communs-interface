import { Input } from '@chakra-ui/react'
import { Controller, useFormContext } from 'react-hook-form'

import { Switch } from '@/components/ui/switch'

import type { EditMaterialFormFormValues } from '../types'
import type { CustomFieldType } from './customFieldsUtils'

type Props = {
  index: number
  type: CustomFieldType
  label: string
}

/** Value input matching the field type; values are kept as canonical strings. */
export function CustomFieldValueInput({ index, type, label }: Props) {
  const { register, control } = useFormContext<EditMaterialFormFormValues>()
  const name = `customFields.${index}.value` as const

  if (type === 'boolean') {
    return (
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <Switch
            checked={field.value === 'true'}
            onCheckedChange={({ checked }) =>
              field.onChange(checked ? 'true' : 'false')
            }
            aria-label={label}
          />
        )}
      />
    )
  }

  return (
    <Input
      size="sm"
      aria-label={label}
      type={type === 'text' ? 'text' : type}
      inputMode={type === 'number' ? 'decimal' : undefined}
      step={type === 'number' ? 'any' : undefined}
      {...register(name)}
    />
  )
}
