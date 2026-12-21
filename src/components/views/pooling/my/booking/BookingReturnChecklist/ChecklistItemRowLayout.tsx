import {
  Badge,
  Box,
  Checkbox as ChakraCheckbox,
  Flex,
  Text,
} from '@chakra-ui/react'
import { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { RequiredAsterisk } from '@/components/atoms/Form/RequiredAsterisk'

import type { ChecklistItem } from './ChecklistItemRow.types'

type LayoutProps = {
  item: ChecklistItem
  index?: number
  compact?: boolean
  isLocalMode: boolean
  isChecked: boolean
  isValidated: boolean
  interacted: boolean
  canValidate: boolean
  handleCheckboxToggle: () => void
  children: ReactNode
}

export function ChecklistItemRowLayout({
  item,
  index,
  compact,
  isLocalMode,
  isChecked,
  isValidated,
  interacted,
  canValidate,
  handleCheckboxToggle,
  children,
}: LayoutProps) {
  const { t } = useTranslation()

  const borderColor = isLocalMode
    ? interacted
      ? { base: 'green.200', _dark: 'green.700' }
      : { base: 'gray.200', _dark: 'gray.600' }
    : isValidated
      ? { base: 'blue.200', _dark: 'blue.700' }
      : isChecked
        ? { base: 'green.200', _dark: 'green.700' }
        : { base: 'gray.200', _dark: 'gray.600' }

  const bg = isLocalMode
    ? interacted
      ? { base: 'green.50', _dark: 'green.950/50' }
      : { base: 'white', _dark: 'whiteAlpha.100' }
    : isValidated
      ? { base: 'blue.50', _dark: 'blue.950/50' }
      : isChecked
        ? { base: 'green.50', _dark: 'green.950/50' }
        : { base: 'white', _dark: 'whiteAlpha.100' }

  return (
    <Box
      borderRadius="xl"
      borderWidth="1.5px"
      borderColor={borderColor}
      bg={bg}
      p={compact ? 2.5 : 4}
      transition="border-color 0.2s ease, background-color 0.2s ease"
    >
      <Flex align="flex-start" gap={compact ? 2.5 : 3}>
        <Flex
          flexShrink={0}
          w={7}
          h={7}
          borderRadius="full"
          align="center"
          justify="center"
          bg={
            isValidated
              ? { base: 'blue.100', _dark: 'blue.900/60' }
              : interacted
                ? { base: 'green.100', _dark: 'green.900/60' }
                : { base: 'gray.100', _dark: 'whiteAlpha.200' }
          }
          transition="background-color 0.2s"
          mt="1px"
        >
          <Text
            fontSize="2xs"
            fontWeight="bold"
            color={
              isValidated
                ? { base: 'blue.700', _dark: 'blue.300' }
                : interacted
                  ? { base: 'green.700', _dark: 'green.300' }
                  : 'fg.subtle'
            }
            fontFamily="mono"
            lineHeight={1}
          >
            {String((index ?? 0) + 1).padStart(2, '0')}
          </Text>
        </Flex>

        <Box flex={1} minW={0}>
          <Flex align="flex-start" justify="space-between" gap={2} mb={1}>
            <Flex align="center" gap={1}>
              <Text
                fontSize="sm"
                fontWeight={interacted ? 'normal' : 'semibold'}
                color="fg"
                lineHeight="short"
              >
                {item.label}
              </Text>
              {item.required && <RequiredAsterisk />}
            </Flex>
            {!item.required && (
              <Badge
                flexShrink={0}
                colorPalette="gray"
                variant="subtle"
                fontSize="2xs"
              >
                {t('pooling.booking.checklist.booking.optionalLabel')}
              </Badge>
            )}
          </Flex>

          {item.description && (
            <Text fontSize="xs" color="fg.muted" mb={2} lineHeight="short">
              {item.description}
            </Text>
          )}

          {children}
        </Box>

        {!isLocalMode && canValidate && (
          <Flex align="center" justify="center" mt={1} pl={2}>
            <ChakraCheckbox.Root
              checked={isValidated}
              colorPalette="brand"
              size="lg"
              onCheckedChange={handleCheckboxToggle}
              cursor="pointer"
            >
              <ChakraCheckbox.HiddenInput
                aria-label={`Valider: ${item.label}`}
              />
              <ChakraCheckbox.Control />
            </ChakraCheckbox.Root>
          </Flex>
        )}
      </Flex>
    </Box>
  )
}
