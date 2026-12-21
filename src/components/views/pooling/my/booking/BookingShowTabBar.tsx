import { Badge, Box, Button, HStack } from '@chakra-ui/react'
import React, { memo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuBoxes,
  LuCalendar,
  LuClipboard,
  LuFileText,
  LuMessageCircle,
} from 'react-icons/lu'

export type BookingShowTabId =
  'calendrier' | 'options' | 'checklists' | 'documents-prix' | 'discussion'

export type BookingShowTabBadges = {
  /** Number of requested variant combinations (COM-247). */
  optionsBadge?: number | null
  checklistsBadge: number | null
  documentsBadge: number | null
}

type BookingShowTabBarProps = {
  activeTab: BookingShowTabId
  onTabChange: (tab: BookingShowTabId) => void
  badges: BookingShowTabBadges
  showChecklists?: boolean
}

const BookingShowTabBarBase = ({
  activeTab,
  onTabChange,
  badges,
  showChecklists = true,
}: BookingShowTabBarProps) => {
  const { t } = useTranslation()

  const tabs: Array<{
    id: BookingShowTabId
    label: string
    icon: React.ElementType
    badge?: number | null
    alertBadge?: boolean
  }> = [
    {
      id: 'calendrier',
      label: t('pooling.booking.show.tabs.calendrier'),
      icon: LuCalendar,
    },
    {
      id: 'options',
      label: t('pooling.booking.show.tabs.options'),
      icon: LuBoxes,
      badge: badges.optionsBadge,
    },
    {
      id: 'checklists',
      label: t('pooling.booking.show.tabs.checklists'),
      icon: LuClipboard,
      badge: badges.checklistsBadge,
    },
    {
      id: 'documents-prix',
      label: t('pooling.booking.show.tabs.documents_prix'),
      icon: LuFileText,
      badge: badges.documentsBadge,
      alertBadge: Boolean(badges.documentsBadge),
    },
    {
      id: 'discussion',
      label: t('pooling.booking.show.tabs.discussion'),
      icon: LuMessageCircle,
    },
  ]

  const visibleTabs = tabs.filter(
    (tab) => tab.id !== 'checklists' || showChecklists
  )

  return (
    <Box
      borderBottomWidth="1px"
      borderColor="border.muted"
      mb={6}
      // Nos Communs : sur téléphone les onglets passent à la ligne au lieu de défiler de côté
      // (« Documents » et « Discussion » étaient cachés à droite sans indice).
      overflowX={{ base: 'visible', md: 'auto' }}
      css={{
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': { display: 'none' },
      }}
    >
      <HStack
        gap={0}
        align="stretch"
        minW={{ base: 0, md: 'fit-content' }}
        flexWrap={{ base: 'wrap', md: 'nowrap' }}
      >
        {visibleTabs.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <Button
              key={tab.id}
              variant="ghost"
              size="sm"
              onClick={() => onTabChange(tab.id)}
              borderRadius="none"
              borderBottomWidth="2px"
              borderBottomColor={isActive ? 'brand.400' : 'transparent'}
              color={isActive ? 'fg' : 'fg.muted'}
              fontWeight={isActive ? 'semibold' : 'medium'}
              fontFamily="heading"
              px={{ base: 3, md: 4 }}
              py={3}
              h="auto"
              gap={2}
              flexShrink={0}
              _hover={{ color: 'fg', bg: 'bg.subtle' }}
              whiteSpace="nowrap"
              mb="-1px"
            >
              <tab.icon size={17} />
              {tab.label}
              {tab.badge != null && (
                <Badge
                  borderRadius="full"
                  minW="18px"
                  h="18px"
                  px={1}
                  fontSize="xs"
                  fontWeight="bold"
                  colorPalette={tab.alertBadge ? 'red' : 'gray'}
                  variant={tab.alertBadge ? 'solid' : 'subtle'}
                  display="grid"
                  placeItems="center"
                >
                  {tab.badge}
                </Badge>
              )}
            </Button>
          )
        })}
      </HStack>
    </Box>
  )
}

export const BookingShowTabBar = memo(BookingShowTabBarBase)
