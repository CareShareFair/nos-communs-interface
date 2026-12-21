import { Field } from '@/components/ui/field'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'

interface TimeSelectProps {
  value?: string | null
  onChange: (value: string) => void
  label: string
  error?: string
  disabled?: boolean
}

const generateTimeOptions = (): string[] => {
  const times: string[] = []
  for (let hour = 8; hour <= 20; hour++) {
    times.push(`${hour.toString().padStart(2, '0')}:00`)
  }
  return times
}

const TIME_OPTIONS = generateTimeOptions()

export const TimeSelect = ({
  value,
  onChange,
  label,
  error,
  disabled,
}: TimeSelectProps) => {
  return (
    <Field
      label={label}
      invalid={!!error}
      disabled={disabled}
      errorText={error}
    >
      <NativeSelectRoot disabled={disabled}>
        <NativeSelectField
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">--</option>
          {TIME_OPTIONS.map((time) => (
            <option key={time} value={time}>
              {time}
            </option>
          ))}
        </NativeSelectField>
      </NativeSelectRoot>
    </Field>
  )
}
