import {
  Box,
  Combobox,
  createListCollection,
  Field,
  HStack,
  Portal,
  Tag,
  Wrap,
} from '@chakra-ui/react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { type BuilderCircle } from './builderCircles'
import { KIND_COLORS, kindFromType } from './networkGraphUtils'

type Props = {
  circles: BuilderCircle[]
  value: string[]
  onChange: (value: string[]) => void
  disabled?: boolean
}

const KindSwatch = ({ type }: { type?: string | null }) => {
  const kind = kindFromType(type)
  return (
    <Box
      boxSize="8px"
      flexShrink={0}
      rounded={kind === 'association' ? 'full' : '3px'}
      bg={KIND_COLORS[kind]}
    />
  )
}

/**
 * Optional multi-select of the network's communities the new one is linked to.
 * Left empty, the new community hangs directly off the network.
 */
export const ParentPicker = ({ circles, value, onChange, disabled }: Props) => {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')

  const byId = useMemo(
    () => new Map(circles.map((circle) => [circle.id, circle])),
    [circles]
  )
  const filtered = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase()
    return circles
      .filter(
        (circle) => !needle || circle.name.toLocaleLowerCase().includes(needle)
      )
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [circles, search])
  const collection = useMemo(
    () =>
      createListCollection({
        items: filtered,
        itemToValue: (circle) => circle.id,
        itemToString: (circle) => circle.name,
      }),
    [filtered]
  )

  const selected = value
    .map((id) => byId.get(id))
    .filter((circle): circle is BuilderCircle => Boolean(circle))

  return (
    <Field.Root disabled={disabled}>
      <Combobox.Root
        multiple
        closeOnSelect
        size="sm"
        collection={collection}
        value={value}
        inputValue={search}
        onValueChange={(details) => {
          onChange(details.value)
          setSearch('')
        }}
        onInputValueChange={(details) => setSearch(details.inputValue)}
        openOnClick
        disabled={disabled}
      >
        <Combobox.Label fontSize="xs" fontWeight="semibold" color="fg.muted">
          {t('networks.show.builder.parents.label')}
        </Combobox.Label>
        {selected.length > 0 && (
          <Wrap gap={1.5}>
            {selected.map((circle) => (
              <Tag.Root
                key={circle.id}
                size="md"
                variant="surface"
                colorPalette="gray"
                rounded="lg"
              >
                <Tag.StartElement>
                  <KindSwatch type={circle.type} />
                </Tag.StartElement>
                <Tag.Label>{circle.name}</Tag.Label>
                <Tag.EndElement>
                  <Tag.CloseTrigger
                    aria-label={t('networks.show.builder.parents.remove', {
                      name: circle.name,
                    })}
                    onClick={() =>
                      onChange(value.filter((id) => id !== circle.id))
                    }
                  />
                </Tag.EndElement>
              </Tag.Root>
            ))}
          </Wrap>
        )}
        <Combobox.Control>
          <Combobox.Input
            rounded="xl"
            placeholder={
              selected.length === 0
                ? t('networks.show.builder.parents.placeholder')
                : undefined
            }
          />
          <Combobox.IndicatorGroup>
            <Combobox.Trigger />
          </Combobox.IndicatorGroup>
        </Combobox.Control>
        <Portal>
          <Combobox.Positioner>
            <Combobox.Content>
              <Combobox.Empty>
                {t('networks.show.builder.parents.empty')}
              </Combobox.Empty>
              {filtered.map((circle) => (
                <Combobox.Item key={circle.id} item={circle}>
                  <HStack gap={2} minW={0}>
                    <KindSwatch type={circle.type} />
                    <Combobox.ItemText truncate>
                      {circle.name}
                    </Combobox.ItemText>
                  </HStack>
                  <Combobox.ItemIndicator />
                </Combobox.Item>
              ))}
            </Combobox.Content>
          </Combobox.Positioner>
        </Portal>
      </Combobox.Root>
    </Field.Root>
  )
}
