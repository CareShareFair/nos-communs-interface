import { IconButton } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronsLeft, LuPin } from 'react-icons/lu'

import { useColorModeValue } from '@/components/ui/color-mode'
import { Tooltip } from '@/components/ui/tooltip'
import { useSidebarActions, useSidebarState } from '@/stores/sidebarStore'

/** Pinned open: collapse it. Collapsed, peeking or not: pin it open (which ends the peek). */
export const SidebarCollapseButton: React.FC = () => {
  const { t } = useTranslation()
  const { isCollapsed } = useSidebarState()
  const { collapse, expand } = useSidebarActions()

  const bgColor = useColorModeValue('gray.100', 'gray.700')
  const hoverBgColor = useColorModeValue('gray.200', 'gray.600')
  const iconColor = useColorModeValue('gray.600', 'gray.300')

  const shouldShowCollapseIcon = !isCollapsed
  const Icon = shouldShowCollapseIcon ? LuChevronsLeft : LuPin

  const handleClick = () => {
    if (shouldShowCollapseIcon) {
      collapse()
    } else {
      expand()
    }
  }

  const tooltipContent = shouldShowCollapseIcon
    ? t('nav.sidebar.collapse')
    : t('nav.sidebar.pin')

  return (
    <Tooltip content={tooltipContent} positioning={{ placement: 'right' }}>
      <IconButton
        aria-label={tooltipContent}
        size="xs"
        variant="ghost"
        bg={bgColor}
        color={iconColor}
        _hover={{ bg: hoverBgColor }}
        onClick={handleClick}
        borderRadius="md"
      >
        <Icon />
      </IconButton>
    </Tooltip>
  )
}
