import { Box, Flex, IconButton, Separator, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuLifeBuoy, LuMail } from 'react-icons/lu'

import { useColorModeValue } from '@/components/ui/color-mode'
import { env } from '@/config/env'
import { PAGE_AIDE } from '@/nosCommuns/aide/parcoursAide'
import { Link } from '@/routing'

/** Nos Communs : adresse de contact publique du site (réglage NEXT_PUBLIC_CONTACT_EMAIL). */
const SUPPORT_EMAIL = env.CONTACT_EMAIL || 'contact@commun.win'

interface SidebarSupportSectionProps {
  isCollapsed?: boolean
}

interface SupportButtonProps {
  icon: React.ReactNode
  label: string
  onClick?: () => void
  to?: string
  isCollapsed?: boolean
}

const SupportButton: React.FC<SupportButtonProps> = ({
  icon,
  label,
  onClick,
  to,
  isCollapsed = false,
}) => {
  const hoverBg = useColorModeValue('gray.100', 'gray.700')
  const textColor = useColorModeValue('gray.600', 'gray.400')

  const innerContent = (
    <>
      {icon}
      {!isCollapsed && (
        <Text fontSize="sm" fontWeight="medium" whiteSpace="nowrap">
          {label}
        </Text>
      )}
    </>
  )

  // No tooltip: hovering the narrow rail unfolds it (see useSidebarPeek), labels included.
  return (
    <Flex
      asChild
      align="center"
      // Same geometry at both widths, as in `RailEntry`: the icon stays on the axis.
      justify="flex-start"
      gap={3}
      px="14px"
      h="44px"
      mx={2}
      my={1}
      borderRadius="lg"
      cursor="pointer"
      color={textColor}
      _hover={{ bg: hoverBg }}
      transition="all 0.15s ease"
      w="auto"
      textDecoration="none"
    >
      {/* Narrow, the icon is the whole control: its name is the label it hides. */}
      {to ? (
        <Link
          to={to}
          onClick={onClick}
          aria-label={isCollapsed ? label : undefined}
        >
          {innerContent}
        </Link>
      ) : (
        <button
          type="button"
          onClick={onClick}
          aria-label={isCollapsed ? label : undefined}
        >
          {innerContent}
        </button>
      )}
    </Flex>
  )
}

export const SidebarSupportSection: React.FC<SidebarSupportSectionProps> = ({
  isCollapsed = false,
}) => {
  const { t } = useTranslation()
  const separatorColor = useColorModeValue('gray.200', 'gray.600')
  const sectionTitleColor = useColorModeValue('gray.500', 'gray.400')

  // Nos Communs : le chat (Crisp), le signalement de bug (Sentry) et la FAQ ne sont pas
  // en service sur cette installation (liens morts). Restent : « Aide & FAQ », qui mène à la
  // page « Par où commencer ? » (étude parcours, lot D), et « Écrire à l'administrateur ».
  const handleWriteToAdmin = () => {
    window.location.href = `mailto:${SUPPORT_EMAIL}`
  }

  return (
    <Box mt="auto" pb={4}>
      <Separator my={3} mx={3} borderColor={separatorColor} />

      {!isCollapsed && (
        <Text
          fontSize="xs"
          fontWeight="semibold"
          color={sectionTitleColor}
          textTransform="uppercase"
          letterSpacing="wider"
          px={4}
          py={2}
          mb={1}
        >
          {t('menu.my.support.title')}
        </Text>
      )}

      <SupportButton
        icon={<LuLifeBuoy size={18} />}
        label={t('menu.my.support.faq')}
        to={PAGE_AIDE}
        isCollapsed={isCollapsed}
      />
      <SupportButton
        icon={<LuMail size={18} />}
        label={t('menu.my.support.writeToAdmin')}
        onClick={handleWriteToAdmin}
        isCollapsed={isCollapsed}
      />
    </Box>
  )
}
