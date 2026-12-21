import { Box, Flex, HStack, Icon, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuKeyRound, LuPlus } from 'react-icons/lu'

import { Button } from '@/components/ui/button'

export type NetworkSsoEmptyStateProps = {
  onConfigure: () => void
}

/** Empty state shown when the SSO feature is available but no IdP is set up. */
export const NetworkSsoEmptyState = ({
  onConfigure,
}: NetworkSsoEmptyStateProps) => {
  const { t } = useTranslation()
  const bullets = [
    t('networks.edit.sso.empty.bullets.oneClick'),
    t('networks.edit.sso.empty.bullets.centralized'),
    t('networks.edit.sso.empty.bullets.domain'),
  ]

  return (
    <Flex
      direction="column"
      align="center"
      textAlign="center"
      gap={4}
      py={{ base: 8, md: 12 }}
      px={{ base: 4, md: 8 }}
      borderWidth="2px"
      borderStyle="dashed"
      borderColor="border"
      borderRadius="2xl"
    >
      <Flex
        align="center"
        justify="center"
        w={16}
        h={16}
        borderRadius="2xl"
        bg="brand.subtle"
        color="brand.fg"
      >
        <LuKeyRound size={30} />
      </Flex>
      <Text textStyle="xl" fontWeight="bold">
        {t('networks.edit.sso.empty.title')}
      </Text>
      <Text color="fg.muted" maxW="md">
        {t('networks.edit.sso.empty.description')}
      </Text>
      <HStack gap={2} wrap="wrap" justify="center">
        {bullets.map((bullet) => (
          <HStack
            key={bullet}
            gap={1.5}
            px={3}
            py={1.5}
            borderRadius="full"
            borderWidth="1px"
            textStyle="sm"
            color="fg.muted"
          >
            <Icon color="green.fg">
              <LuCheck size={13} />
            </Icon>
            <Box>{bullet}</Box>
          </HStack>
        ))}
      </HStack>
      <Button colorPalette="brand" onClick={onConfigure} mt={2}>
        <LuPlus />
        {t('networks.edit.sso.empty.cta')}
      </Button>
    </Flex>
  )
}
