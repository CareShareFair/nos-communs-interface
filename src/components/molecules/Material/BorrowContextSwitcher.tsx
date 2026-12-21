import {
  Avatar,
  Box,
  Button,
  HStack,
  Menu,
  Portal,
  Text,
  VStack,
} from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronsUpDown } from 'react-icons/lu'

import { useSwitchContext } from '@/hooks/useSwitchContext'

interface BorrowableCircle {
  iri: string
  slug: string
  name: string
}

interface BorrowContextSwitcherProps {
  /** Circles where the user can borrow in circle context. */
  borrowableCircleContexts: BorrowableCircle[]
  /** True when the user is currently navigating in a circle/network context. */
  isCommunityContext: boolean
  /** IRI of the current user, used to switch back to user context. */
  userIri: string | null | undefined
}

export const BorrowContextSwitcher: React.FC<BorrowContextSwitcherProps> = ({
  borrowableCircleContexts,
  isCommunityContext,
  userIri,
}) => {
  const { t } = useTranslation()
  const { switchContext, isSwitching } = useSwitchContext()

  const handleSwitch = (iri: string | null, name?: string | null) => {
    void switchContext(iri, name)
  }

  // In user context but material only available in community context
  if (!isCommunityContext && borrowableCircleContexts.length > 0) {
    return (
      <VStack align="stretch" gap={3}>
        <Text fontSize="sm" color="fg.muted">
          {t('pooling.material.borrowContextSwitcher.communityOnlyMessage')}
        </Text>

        {borrowableCircleContexts.length === 1 ? (
          <Button
            variant="outline"
            colorPalette="brand"
            loading={isSwitching}
            onClick={() =>
              handleSwitch(
                borrowableCircleContexts[0].iri,
                borrowableCircleContexts[0].name
              )
            }
          >
            <Avatar.Root size="2xs">
              <Avatar.Fallback name={borrowableCircleContexts[0].name} />
            </Avatar.Root>
            {t('pooling.material.borrowContextSwitcher.switchTo', {
              name: borrowableCircleContexts[0].name,
            })}
          </Button>
        ) : (
          <Menu.Root>
            <Menu.Trigger asChild>
              <Button
                variant="outline"
                colorPalette="brand"
                loading={isSwitching}
              >
                {t('pooling.material.borrowContextSwitcher.chooseContext')}
                <LuChevronsUpDown />
              </Button>
            </Menu.Trigger>
            <Portal>
              <Menu.Positioner>
                <Menu.Content minW="220px">
                  {borrowableCircleContexts.map((circle) => (
                    <Menu.Item
                      key={circle.iri}
                      value={circle.iri}
                      onSelect={() => handleSwitch(circle.iri, circle.name)}
                    >
                      <HStack gap={2}>
                        <Avatar.Root size="2xs">
                          <Avatar.Fallback name={circle.name} />
                        </Avatar.Root>
                        <Text fontSize="sm">{circle.name}</Text>
                      </HStack>
                    </Menu.Item>
                  ))}
                </Menu.Content>
              </Menu.Positioner>
            </Portal>
          </Menu.Root>
        )}
      </VStack>
    )
  }

  // In community context but material only available in user (member) context
  if (isCommunityContext && borrowableCircleContexts.length === 0 && userIri) {
    return (
      <VStack align="stretch" gap={3}>
        <Text fontSize="sm" color="fg.muted">
          {t('pooling.material.borrowContextSwitcher.memberOnlyMessage')}
        </Text>
        <Button
          variant="outline"
          colorPalette="brand"
          loading={isSwitching}
          onClick={() => handleSwitch(userIri, null)}
        >
          {t('pooling.material.borrowContextSwitcher.switchToUserContext')}
        </Button>
      </VStack>
    )
  }

  return null
}
