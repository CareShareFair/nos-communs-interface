import { Box, Text } from '@chakra-ui/react'

import { OwnershipMaterialOption } from './OwnershipMaterialForm.types'

interface MultiSelectProps {
  value: string[]
  onChange: (value: string[]) => void
  options: OwnershipMaterialOption[]
  name: string
  label: string
  placeholder: string
  error?: string
}

export const MultiSelect = ({
  value,
  onChange,
  options,
  name,
  label,
  placeholder,
  error,
}: MultiSelectProps) => {
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedValues = Array.from(
      e.target.selectedOptions,
      (option) => option.value
    )
    onChange(selectedValues)
  }

  return (
    <Box>
      <Text mb={2}>{label}</Text>
      <select
        name={name}
        value={value}
        onChange={handleChange}
        multiple
        style={{
          width: '100%',
          padding: '8px',
          border: `1px solid ${error ? '#E53E3E' : '#E2E8F0'}`,
          borderRadius: '6px',
        }}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <Text color="red.500" fontSize="sm" mt={1}>
          {error}
        </Text>
      )}
    </Box>
  )
}
