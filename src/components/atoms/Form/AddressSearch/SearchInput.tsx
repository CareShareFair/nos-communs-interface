import { Input } from '@chakra-ui/react'
import React, { forwardRef } from 'react'

import { SearchInputProps } from './types'

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  (
    { value, onChange, placeholder, width, onEnter, id, ariaLabel, ariaControls },
    ref
  ) => {
    return (
      <Input
        ref={ref}
        id={id}
        type="text"
        autoComplete="street-address"
        aria-label={ariaLabel}
        aria-controls={ariaControls}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          // Enter would send the form with the address saved before: pick instead.
          if (e.key === 'Enter') {
            e.preventDefault()
            onEnter?.()
          }
        }}
        placeholder={placeholder}
        width={width}
      />
    )
  }
)

SearchInput.displayName = 'SearchInput'
