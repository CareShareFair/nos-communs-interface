import { HStack, Input, Text, VStack } from '@chakra-ui/react'
import { useEffect, useState } from 'react'
import { LuMinus, LuPlus } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'

interface HourPickerProps {
  label: string
  value: number
  min: number
  max: number
  onChange: (val: number) => void
}

export const HourPicker = ({
  label,
  value,
  min,
  max,
  onChange,
}: HourPickerProps) => {
  const [inputValue, setInputValue] = useState(String(value).padStart(2, '0'))

  useEffect(() => {
    setInputValue(String(value).padStart(2, '0'))
  }, [value])

  const handleBlur = () => {
    let num = parseInt(inputValue)
    if (isNaN(num)) num = value
    const clamped = Math.max(min, Math.min(max, num))
    onChange(clamped)
    setInputValue(String(clamped).padStart(2, '0'))
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleBlur()
  }

  const btnBg = useColorModeValue('white', 'gray.800')
  const btnBorder = useColorModeValue('gray.200', 'gray.700')
  const valBg = useColorModeValue('gray.50', 'gray.950')

  return (
    <VStack align="flex-start" gap={2} flex={1}>
      <Text
        fontSize="9px"
        fontWeight="800"
        color="gray.500"
        textTransform="uppercase"
        letterSpacing="0.06em"
      >
        {label}
      </Text>
      <HStack
        gap={3}
        w="full"
        bg={valBg}
        border="1px solid"
        borderColor="gray.200"
        _dark={{ borderColor: 'gray.800' }}
        borderRadius="18px"
        p={2}
      >
        <Button
          size="sm"
          variant="outline"
          borderRadius="full"
          w="36px"
          h="36px"
          p={0}
          bg={btnBg}
          borderColor={btnBorder}
          colorPalette="gray"
          _hover={{ bg: 'gray.100', _dark: { bg: 'whiteAlpha.100' } }}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          <LuMinus size={18} />
        </Button>
        <Input
          variant="flushed"
          size="sm"
          textAlign="center"
          fontWeight="800"
          fontSize="lg"
          p={0}
          h="auto"
          border="none"
          outline="none"
          value={`${inputValue}:00`}
          onChange={(e) => {
            const val = e.target.value.replace(':00', '').slice(0, 2)
            if (/^\d*$/.test(val)) setInputValue(val)
          }}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
        />
        <Button
          size="sm"
          variant="outline"
          borderRadius="full"
          w="36px"
          h="36px"
          p={0}
          bg={btnBg}
          borderColor={btnBorder}
          colorPalette="gray"
          _hover={{ bg: 'gray.100', _dark: { bg: 'whiteAlpha.100' } }}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
        >
          <LuPlus size={18} />
        </Button>
      </HStack>
    </VStack>
  )
}
