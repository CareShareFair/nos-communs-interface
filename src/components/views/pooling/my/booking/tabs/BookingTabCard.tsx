import { Box, Flex, HStack, Text } from '@chakra-ui/react'
import React from 'react'

export type BookingTabCardProps = {
  icon: React.ReactElement
  iconBg: string
  iconColor: string
  title: string
  subtitle?: string
  children: React.ReactNode
}

export const BookingTabCard = ({
  icon,
  iconBg,
  iconColor,
  title,
  subtitle,
  children,
}: BookingTabCardProps) => (
  <Box
    bg="bg.panel"
    borderWidth="2px"
    borderRadius="2xl"
    p={5}
    display="flex"
    flexDirection="column"
    gap={4}
  >
    <HStack gap={4}>
      <Flex
        w={12}
        h={12}
        borderRadius="xl"
        bg={iconBg}
        color={iconColor}
        align="center"
        justify="center"
        flexShrink={0}
      >
        {icon}
      </Flex>
      <Box minW={0}>
        <Text fontWeight="bold" fontSize="lg" lineHeight="short">
          {title}
        </Text>
        {subtitle && (
          <Text fontSize="sm" color="fg.muted">
            {subtitle}
          </Text>
        )}
      </Box>
    </HStack>
    {children}
  </Box>
)
