import { NumberInput as ChakraNumberInput } from '@chakra-ui/react'
import * as React from 'react'

export interface NumberInputProps extends ChakraNumberInput.RootProps {}

export const NumberInputRoot = React.forwardRef<
  HTMLDivElement,
  NumberInputProps
>((props, ref) => {
  const { children, ...rest } = props
  return (
    <ChakraNumberInput.Root
      ref={ref}
      variant="outline"
      // Nos Communs : libellés en français pour les lecteurs d'écran (« increment value »).
      translations={{
        incrementLabel: 'Augmenter',
        decrementLabel: 'Diminuer',
      }}
      {...rest}
    >
      {children}
      {/* Nos Communs : sur écran tactile, les flèches (19 × 17 px) étaient impossibles à
          toucher ; le clavier numérique du téléphone suffit. */}
      <ChakraNumberInput.Control
        css={{ '@media (pointer: coarse)': { display: 'none' } }}
      >
        <ChakraNumberInput.IncrementTrigger />
        <ChakraNumberInput.DecrementTrigger />
      </ChakraNumberInput.Control>
    </ChakraNumberInput.Root>
  )
})

export const NumberInputField = ChakraNumberInput.Input
export const NumberInputScrubber = ChakraNumberInput.Scrubber
export const NumberInputLabel = ChakraNumberInput.Label
