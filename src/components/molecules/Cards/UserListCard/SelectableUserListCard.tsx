import { Card, Flex, Heading, Stack, Text } from '@chakra-ui/react'
import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { FluidCard } from '@/components/atoms/Animation/FluidCard'
import { UserStackedAvatars } from '@/components/molecules/User/UserStackedAvatars'
import { useColorModeValue } from '@/components/ui/color-mode'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

import { SelectableCard } from '../SelectableCard/SelectableCard'

export interface UserListCardData {
  id: string
  slug: string
  name: string
  users?: {
    totalCount?: number
    edges?: Array<{ node?: any }>
  }
}

export interface SelectableUserListCardProps {
  listData: UserListCardData
  isSelected: boolean
  isSelectionMode: boolean
  onSelectionChange: (listId: string) => void
  onRegularClick?: () => void
}

export const SelectableUserListCard: React.FC<SelectableUserListCardProps> = ({
  listData,
  isSelected,
  isSelectionMode,
  onSelectionChange,
  onRegularClick,
}) => {
  const { t } = useTranslation()
  const colorModeBG = useColorModeValue('gray.300', 'gray.800')
  const navigationUrl = generatePath(UserRoutes.EditMyList, {
    slug: listData.slug,
  })

  const extraCount =
    (listData.users?.totalCount || 0) - (listData.users?.edges?.length || 0)

  return (
    <SelectableCard
      id={listData.id}
      isSelected={isSelected}
      isSelectionMode={isSelectionMode}
      onSelectionChange={onSelectionChange}
      navigationUrl={navigationUrl}
      onRegularClick={onRegularClick}
    >
      <FluidCard>
        <Card.Root maxW="sm" bg={colorModeBG} rounded="2xl">
          <Card.Body>
            <Stack mt="6" gap="3">
              <Heading size="md">{listData.name}</Heading>
              <Text>
                {t('pooling.my_lists.index.users.numberInList', {
                  count: listData.users?.totalCount,
                })}
              </Text>
              <Flex justifyContent="center">
                <UserStackedAvatars
                  users={listData.users?.edges?.map((edge) => edge.node!)}
                />
                {extraCount > 0 && (
                  <Text ml={2} fontWeight="bold" color="gray.500">
                    +{extraCount}
                  </Text>
                )}
              </Flex>
            </Stack>
          </Card.Body>
        </Card.Root>
      </FluidCard>
    </SelectableCard>
  )
}
