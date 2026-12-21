import { IconButton } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuEllipsisVertical } from 'react-icons/lu'

import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/menu'

const T = 'admin:list.views'

/**
 * The actions of a view the admin may change, as plain menu items (no drag and drop):
 * - a view of this browser: rename, move, send to the server (for oneself or the team), delete;
 * - a server view: rename, pin, share or keep private, watch in « Aujourd'hui », delete.
 */
export function ViewActionsMenu({
  name,
  source,
  canMoveLeft = false,
  canMoveRight = false,
  serverAvailable = false,
  pinned = false,
  team = false,
  watched = false,
  onRename,
  onMove,
  onDelete,
  onPromote,
  onTogglePin,
  onShare,
  onWatch,
}: {
  name: string
  source: 'local' | 'server'
  canMoveLeft?: boolean
  canMoveRight?: boolean
  serverAvailable?: boolean
  pinned?: boolean
  team?: boolean
  watched?: boolean
  onRename: () => void
  onMove?: (delta: -1 | 1) => void
  onDelete: () => void
  onPromote?: (visibility: 'private' | 'team') => void
  onTogglePin?: () => void
  onShare?: (team: boolean) => void
  onWatch?: () => void
}) {
  const { t } = useTranslation()
  return (
    <MenuRoot positioning={{ placement: 'bottom-end' }}>
      <MenuTrigger asChild>
        <IconButton
          size="xs"
          variant="ghost"
          aria-label={t(`${T}.actions`, { name })}
        >
          <LuEllipsisVertical aria-hidden />
        </IconButton>
      </MenuTrigger>
      <MenuContent>
        <MenuItem value="rename" onClick={onRename}>
          {t(`${T}.rename`)}
        </MenuItem>
        {source === 'local' && onMove && (
          <>
            <MenuItem
              value="left"
              disabled={!canMoveLeft}
              onClick={() => onMove(-1)}
            >
              {t(`${T}.moveLeft`)}
            </MenuItem>
            <MenuItem
              value="right"
              disabled={!canMoveRight}
              onClick={() => onMove(1)}
            >
              {t(`${T}.moveRight`)}
            </MenuItem>
          </>
        )}
        {source === 'local' && serverAvailable && onPromote && (
          <>
            <MenuItem value="promote-team" onClick={() => onPromote('team')}>
              {t(`${T}.saveForTeam`)}
            </MenuItem>
            <MenuItem
              value="promote-private"
              onClick={() => onPromote('private')}
            >
              {t(`${T}.saveOnServer`)}
            </MenuItem>
          </>
        )}
        {source === 'server' && (
          <>
            <MenuItem value="pin" onClick={onTogglePin}>
              {t(pinned ? `${T}.unpin` : `${T}.pin`)}
            </MenuItem>
            <MenuItem value="share" onClick={() => onShare?.(!team)}>
              {t(team ? `${T}.makePrivate` : `${T}.saveForTeam`)}
            </MenuItem>
            <MenuItem value="watch" onClick={onWatch}>
              {t(watched ? `${T}.editWatch` : `${T}.watch`)}
            </MenuItem>
          </>
        )}
        <MenuSeparator />
        <MenuItem value="delete" color="fg.error" onClick={onDelete}>
          {t(`${T}.delete`)}
        </MenuItem>
      </MenuContent>
    </MenuRoot>
  )
}
