import { Box, Flex, Text } from '@chakra-ui/react'

interface OptionsSectionProps {
  title: string
  description?: string
  children: React.ReactNode
  action?: React.ReactNode
}

export const OptionsSection = ({
  title,
  description,
  children,
  action,
}: OptionsSectionProps) => (
  <Box borderWidth="1px" borderRadius="xl" overflow="hidden">
    <Flex
      justify="space-between"
      align="center"
      px={5}
      py={4}
      bg="bg.subtle"
      borderBottomWidth="1px"
    >
      <Box>
        <Text fontWeight="semibold" fontSize="sm">
          {title}
        </Text>
        {description && (
          <Text fontSize="xs" color="fg.muted" mt={0.5}>
            {description}
          </Text>
        )}
      </Box>
      {action}
    </Flex>
    <Box px={5} py={4}>
      {children}
    </Box>
  </Box>
)
