import { HStack } from '@chakra-ui/react'

import { Field } from '@/components/ui/field'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'

export type UserPermissionSelectOption<TValue extends string> = {
  value: TValue
  label: string
}

type UserPermissionSelectProps<TValue extends string> = {
  label: string
  value: TValue
  options: Array<UserPermissionSelectOption<TValue>>
  width?: string
  onChange: (value: TValue) => void
}

export const UserPermissionSelect = <TValue extends string>({
  label,
  value,
  options,
  width = '180px',
  onChange,
}: UserPermissionSelectProps<TValue>) => {
  return (
    <HStack>
      <Field label={label}>
        <NativeSelectRoot size="xs" width={width}>
          <NativeSelectField
            value={value}
            onChange={(event) => onChange(event.target.value as TValue)}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelectField>
        </NativeSelectRoot>
      </Field>
    </HStack>
  )
}
