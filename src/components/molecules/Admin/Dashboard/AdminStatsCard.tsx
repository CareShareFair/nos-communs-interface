import { Card, Icon, Stack, Text } from '@chakra-ui/react'
import React from 'react'

import { Link } from '@/routing'

interface AdminStatsCardProps {
  title: string
  value: string | number
  icon: React.ReactElement
  href?: string
  colorPalette?: string
  secondary?: React.ReactNode
  sparkline?: React.ReactNode
  trend?: {
    value: string
    type: 'increase' | 'decrease' | 'neutral'
  }
}

export const AdminStatsCard = ({
  title,
  value,
  icon,
  href,
  colorPalette = 'blue',
  secondary,
  sparkline,
  trend,
}: AdminStatsCardProps) => {
  const CardContent = (
    <Card.Root
      overflow="hidden"
      _hover={
        href ? { transform: 'translateY(-2px)', shadow: 'lg' } : undefined
      }
      transition="all 0.2s"
      cursor={href ? 'pointer' : 'default'}
    >
      <Card.Body gap="2">
        <Icon size="lg" color={`${colorPalette}.solid`}>
          {icon}
        </Icon>
        <Stack gap="0" flex="1" justify="flex-end">
          <Text
            textStyle={{ base: '3xl', md: '4xl' }}
            fontWeight="bold"
            color="fg"
          >
            {value}
          </Text>
          <Text fontSize="sm" color="fg.muted">
            {title}
          </Text>
          {trend && (
            <Text
              fontSize="xs"
              color={
                trend.type === 'increase'
                  ? 'green.500'
                  : trend.type === 'decrease'
                    ? 'red.500'
                    : 'fg.muted'
              }
            >
              {trend.value}
            </Text>
          )}
          {secondary}
        </Stack>
      </Card.Body>
      {sparkline}
    </Card.Root>
  )

  if (href) {
    return (
      <Link to={href} style={{ textDecoration: 'none' }}>
        {CardContent}
      </Link>
    )
  }

  return CardContent
}
