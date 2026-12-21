import { Box, Span, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuBuilding } from 'react-icons/lu'

import { Button } from '@/components/ui/button'

import { LastUsedBadge } from '../LastUsedBadge'

interface CustomSsoButtonProps {
  /** Label the network administrator gave its connector (e.g. "Mégalis Bretagne"). */
  displayName: string
  onClick: () => void
  loading?: boolean
  /** This is the method that succeeded last time on this browser (see lastLoginMethod). */
  lastUsed?: boolean
}

/**
 * Sign-in button for a network's own OIDC connector. Mirrors the ProConnect button's anatomy
 * (icon on the left, two stacked lines) so the two states of the login card feel like one
 * design, but in Communo's own colours since no external charter applies here.
 */
export const CustomSsoButton = ({
  displayName,
  onClick,
  loading,
  lastUsed,
}: CustomSsoButtonProps) => {
  const { t } = useTranslation()

  return (
    <Stack gap={2.5} align="center" w="full">
      {/* Positioning context for the last-used pastille; inline-block so it hugs the button. */}
      <Box position="relative" display="inline-block">
        {lastUsed ? <LastUsedBadge /> : null}
        <Button
          type="button"
          onClick={onClick}
          loading={loading}
          display="block"
          position="relative"
          minH="56px"
          h="auto"
          p={0}
          textAlign="left"
          borderRadius="0"
          bg="sso.custom.bg"
          color="white"
          _hover={{ bg: 'sso.custom.hoverBg' }}
          _active={{ bg: 'sso.custom.activeBg' }}
          _focusVisible={{
            outline: '2px solid',
            outlineColor: 'sso.custom.accent',
            outlineOffset: '2px',
          }}
        >
          <Box
            as="span"
            position="absolute"
            left="18px"
            top="50%"
            transform="translateY(-50%)"
            display="flex"
            color="sso.custom.accent"
          >
            <LuBuilding size={32} aria-hidden focusable="false" />
          </Box>
          <Box as="span" display="block" pl="66px" pr="20px" py="8px">
            <Span display="block" fontSize="14px" lineHeight="24px">
              {t('login.sso.custom.prefix')}
            </Span>
            <Span
              display="block"
              fontSize="18px"
              lineHeight="24px"
              fontWeight="bold"
            >
              {displayName}
            </Span>
          </Box>
        </Button>
      </Box>
      <Text fontSize="13px" color="sso.note.fg" textAlign="center">
        {t('login.sso.custom.adminNote')}
      </Text>
    </Stack>
  )
}
