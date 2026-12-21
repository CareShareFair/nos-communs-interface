import { Accordion, Box, HStack, Text } from '@chakra-ui/react'
import React from 'react'
import { LuChevronDown } from 'react-icons/lu'

export interface GroupAccordionItemProps {
  /** The unique value for the accordion item */
  value: string
  /** The icon to display in the header */
  icon: React.ReactNode
  /** The color scheme for the icon background (e.g. 'yellow', 'blue', 'pink', 'green') */
  colorScheme: string
  /** The title of the accordion group */
  title: string
  /** Short text shown below the title when the item is collapsed */
  summary?: React.ReactNode
  /**
   * Override/inheritance status. When set:
   * - 'customized': purple highlight, "Personnalisé" badge, "Modifier" CTA
   * - 'inherited': gray badge, "Personnaliser" CTA
   * - 'none' (default): standard chevron indicator
   */
  status?: 'customized' | 'inherited' | 'none'
  /** Content of the accordion group */
  children: React.ReactNode
  /** Margin bottom (default 4) */
  mb?: number
}

export const GroupAccordionItem = ({
  value,
  icon,
  colorScheme,
  title,
  summary,
  status = 'none',
  children,
  mb = 4,
}: GroupAccordionItemProps) => {
  const isCustomized = status === 'customized'
  const isInherited = status === 'inherited'

  return (
    <Accordion.Item
      value={value}
      bg={isCustomized ? 'purple.50' : 'white'}
      className="group"
      _dark={{
        bg: isCustomized ? 'purple.900/20' : 'gray.800',
        borderColor: 'gray.700',
        _expanded: {
          borderColor: isCustomized ? 'purple.400' : 'gray.700',
        },
      }}
      borderWidth="1px"
      borderColor="gray.200"
      _expanded={{
        borderColor: isCustomized ? 'purple.300' : 'gray.200',
      }}
      borderRadius="2xl"
      mb={mb}
    >
      <Accordion.ItemTrigger
        px={4}
        py={3}
        _hover={{
          bg: isCustomized ? 'purple.100' : 'gray.50',
          _dark: { bg: 'whiteAlpha.50' },
        }}
        _expanded={{
          borderBottomWidth: '1px',
          borderBottomColor: isCustomized ? 'purple.200' : 'gray.200',
          borderBottomRadius: 'none',
          _dark: {
            borderBottomColor: isCustomized ? 'purple.600' : 'gray.700',
          },
        }}
      >
        <HStack gap={3} flex={1}>
          <Box
            p={2}
            bg={`${colorScheme}.100`}
            color={`${colorScheme}.600`}
            _dark={{ bg: `${colorScheme}.900`, color: `${colorScheme}.300` }}
            borderRadius="md"
          >
            {icon}
          </Box>
          <Box flex={1} textAlign="left">
            <HStack gap={2}>
              <Text fontWeight="bold" fontSize="sm">
                {title}
              </Text>
              {isCustomized && (
                <Box
                  as="span"
                  fontSize="10px"
                  fontWeight="bold"
                  textTransform="uppercase"
                  bg="brand.100"
                  color="brand.700"
                  _dark={{ bg: 'purple.900', color: 'purple.300' }}
                  px={2}
                  py={0.5}
                  borderRadius="full"
                >
                  Personnalisé
                </Box>
              )}
              {isInherited && (
                <Box
                  as="span"
                  fontSize="10px"
                  fontWeight="bold"
                  textTransform="uppercase"
                  bg="gray.100"
                  color="gray.600"
                  _dark={{ bg: 'whiteAlpha.200', color: 'gray.300' }}
                  px={2}
                  py={0.5}
                  borderRadius="full"
                >
                  Hérité
                </Box>
              )}
            </HStack>
            {summary && (
              <Text
                fontSize="xs"
                color="fg.muted"
                mt={0.5}
                lineHeight="short"
                css={{
                  '.group[data-state=open] &': { display: 'none' },
                }}
              >
                {summary}
              </Text>
            )}
          </Box>
        </HStack>
        {status === 'none' ? (
          <Accordion.ItemIndicator>
            <LuChevronDown />
          </Accordion.ItemIndicator>
        ) : (
          <Text
            fontSize="sm"
            fontWeight="semibold"
            color="brand.fg"
            _dark={{ color: 'blue.400' }}
          >
            {isCustomized ? 'Modifier' : 'Personnaliser'}
          </Text>
        )}
      </Accordion.ItemTrigger>
      <Accordion.ItemContent>
        <Box px={4} pt={4} pb={4}>
          {children}
        </Box>
      </Accordion.ItemContent>
    </Accordion.Item>
  )
}
