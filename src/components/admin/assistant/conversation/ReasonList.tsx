import { Box, HStack, Stack, Text } from '@chakra-ui/react'
import { LuCircleAlert, LuTriangleAlert } from 'react-icons/lu'

/** Warnings (orange) or blocking reasons (red) of a proposal or of one of its steps. */
export function ReasonList({
  items,
  tone,
  label,
}: {
  items: readonly string[]
  tone: 'warning' | 'error'
  label: string
}) {
  if (items.length === 0) return null
  return (
    <Stack
      gap="1"
      bg={tone === 'warning' ? 'orange.subtle' : 'red.subtle'}
      color={tone === 'warning' ? 'orange.fg' : 'red.fg'}
      borderRadius="sm"
      p="2"
    >
      <Text fontWeight="semibold" fontSize="xs">
        {label}
      </Text>
      <Stack as="ul" gap="1" ps="0" listStyleType="none">
        {items.map((item, index) => (
          <HStack as="li" key={index} gap="1.5" align="flex-start">
            <Box mt="0.5" aria-hidden>
              {tone === 'warning' ? <LuTriangleAlert /> : <LuCircleAlert />}
            </Box>
            <Text>{item}</Text>
          </HStack>
        ))}
      </Stack>
    </Stack>
  )
}
