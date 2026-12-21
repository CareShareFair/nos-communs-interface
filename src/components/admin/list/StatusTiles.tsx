import { Button, chakra, HStack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import {
  applyTile,
  isTileActive,
  type ListPreset,
  type ListTileGroup,
  withoutFields,
} from './core/entityConfig'
import type { ListSpec } from './core/listSpec'
import { useListCounts } from './useListCount'

function Tile({
  spec,
  group,
  tile,
  target,
  count,
  failed,
  onSpecChange,
}: {
  spec: ListSpec
  group: ListTileGroup
  tile: ListPreset
  /** The spec once this tile is applied. */
  target: ListSpec
  count: number | undefined
  failed: boolean
  onSpecChange: (spec: ListSpec) => void
}) {
  const { t } = useTranslation()
  const active = isTileActive(spec, group, tile)

  return (
    <Button
      variant={active ? 'subtle' : 'outline'}
      colorPalette={active ? (tile.palette ?? 'gray') : 'gray'}
      aria-pressed={active}
      height="auto"
      py="2"
      px="4"
      flexDirection="column"
      alignItems="flex-start"
      gap="0"
      minW="32"
      // A second click on the active tile lifts its filter.
      onClick={() =>
        onSpecChange(active ? withoutFields(spec, group.fields) : target)
      }
    >
      <Text fontSize="xs" color="fg.muted" fontWeight="medium">
        {t(tile.labelKey)}
      </Text>
      <Text fontSize="xl" fontWeight="semibold" minH="7">
        {count ?? (failed ? '–' : '…')}
      </Text>
    </Button>
  )
}

/** Named clause sets with their counts; clicking one filters the list by it. At most 8 tiles. */
export function StatusTiles({
  group,
  spec,
  onSpecChange,
}: {
  group: ListTileGroup
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
}) {
  const { t } = useTranslation()
  const targets = group.tiles.map((tile) => applyTile(spec, group, tile))
  // Every tile in one request.
  const { counts, failed } = useListCounts(targets)
  return (
    <chakra.div role="group" aria-label={t('admin:list.tiles.label')}>
      <HStack gap="3" wrap="wrap">
        {group.tiles.map((tile, index) => (
          <Tile
            key={tile.id}
            spec={spec}
            group={group}
            tile={tile}
            target={targets[index]}
            count={counts[index]}
            failed={failed}
            onSpecChange={onSpecChange}
          />
        ))}
      </HStack>
    </chakra.div>
  )
}
