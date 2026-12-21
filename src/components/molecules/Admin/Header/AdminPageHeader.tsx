import {
  Badge,
  Button,
  Container,
  Flex,
  Heading,
  HStack,
  Stack,
} from '@chakra-ui/react'
import React from 'react'

interface AdminPageHeaderProps {
  title: React.ReactNode
  subtitle?: React.ReactNode
  badge?: {
    text: string
    colorPalette?: string
  }
  actions?: React.ReactNode
  children?: React.ReactNode
}

export const AdminPageHeader = ({
  title,
  subtitle,
  badge,
  actions,
  children,
}: AdminPageHeaderProps) => {
  return (
    <Container
      maxW="full"
      py={{ base: '6', md: '8' }}
      bg="bg.subtle"
      borderBottomWidth="1px"
    >
      <Flex
        justify="space-between"
        align="flex-start"
        gap="8"
        direction={{ base: 'column', md: 'row' }}
      >
        <Stack gap="3">
          <HStack align="center" gap="3">
            <Heading size="2xl" color="fg">
              {title}
            </Heading>
            {badge && (
              <Badge
                size="md"
                colorPalette={badge.colorPalette || 'gray'}
                fontWeight="medium"
              >
                {badge.text}
              </Badge>
            )}
          </HStack>
          {subtitle && <div color="fg.muted">{subtitle}</div>}
        </Stack>

        {actions && <HStack gap="4">{actions}</HStack>}
      </Flex>
      {children && <Stack mt="6">{children}</Stack>}
    </Container>
  )
}
