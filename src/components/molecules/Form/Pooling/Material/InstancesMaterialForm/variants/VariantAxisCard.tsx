import {
  chakra,
  Field,
  Flex,
  HStack,
  Input,
  Span,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuTrash2 } from 'react-icons/lu'

import { ThreeDotsMenu } from '@/components/atoms/Menu/ThreeDotsMenu'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { Tag } from '@/components/ui/tag'

import {
  MAX_AXIS_NAME_LENGTH,
  MAX_VALUES_PER_AXIS,
  useVariantAxes,
} from './useVariantAxes'
import { ValueChipInput } from './ValueChipInput'
import { ValueColorDot } from './ValueColorDot'
import { axisNameCollides } from './variantsFormUtils'

const NO_PROGRESS = { completed: 0, total: 0, percentage: 0 }

/** One variant axis: its name and its values as removable chips. */
export function VariantAxisCard({ index }: { index: number }) {
  const { t } = useTranslation()
  const {
    axes,
    renameAxis,
    addValue,
    removeValue,
    removeAxis,
    setColorsEnabled,
    setValueColor,
    hasData,
  } = useVariantAxes()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const nameId = useId()
  const axis = axes[index]

  if (!axis) return null
  const nameCollides = axisNameCollides(axes, index, axis.name)
  const title = t('pooling.form.variants.axis.title', { index: index + 1 })
  const colorsEnabled = axis.colorsEnabled ?? false

  const requestRemove = () => {
    if (axis.values.length > 0 && hasData()) setConfirmOpen(true)
    else removeAxis(index)
  }

  return (
    <Stack gap={3} p={4} borderWidth="1px" borderRadius="lg" bg="bg">
      <HStack justify="space-between" gap={2}>
        <chakra.label
          htmlFor={nameId}
          fontSize="xs"
          fontWeight="semibold"
          letterSpacing="wider"
          textTransform="uppercase"
          color="fg.muted"
        >
          {title}
          {index > 0 && (
            <Span fontWeight="normal">
              {' · '}
              {t('pooling.form.variants.axis.optional')}
            </Span>
          )}
        </chakra.label>
        <ThreeDotsMenu
          vertical
          ariaLabel={t('pooling.form.variants.axis.actions', {
            name: axis.name.trim() || title,
          })}
          onSelect={(key) => {
            if (key === 'colors') setColorsEnabled(index, !colorsEnabled)
            else if (key === 'remove') requestRemove()
          }}
          buttons={[
            {
              key: 'colors',
              label: t('pooling.form.variants.colors.toggle'),
              checked: colorsEnabled,
            },
            {
              key: 'remove',
              label: t('pooling.form.variants.axis.remove'),
              icon: <LuTrash2 />,
              destructive: true,
            },
          ]}
        />
      </HStack>

      <Field.Root invalid={nameCollides} ids={{ control: nameId }}>
        <Input
          size="sm"
          fontWeight="semibold"
          maxLength={MAX_AXIS_NAME_LENGTH}
          placeholder={t('pooling.form.variants.axis.namePlaceholder')}
          value={axis.name}
          onChange={(event) => renameAxis(index, event.target.value)}
          onKeyDown={(event) => {
            // Enter must not submit the material form.
            if (event.key === 'Enter') event.preventDefault()
          }}
        />
        <Field.ErrorText>
          {t('pooling.form.variants.axis.duplicateName')}
        </Field.ErrorText>
      </Field.Root>

      <Flex as="ul" wrap="wrap" gap={2} listStyleType="none" m={0} p={0}>
        {axis.values.map((value, valueIndex) => (
          <li key={value.valueId ?? value.label}>
            <Tag
              size="lg"
              variant="subtle"
              borderRadius="full"
              closable
              closeLabel={t('pooling.form.variants.axis.removeValue', {
                label: value.label,
              })}
              onClose={() => removeValue(index, valueIndex)}
              startElement={
                colorsEnabled ? (
                  <ValueColorDot
                    label={value.label}
                    color={value.color}
                    onCommit={(hex) => setValueColor(index, valueIndex, hex)}
                  />
                ) : undefined
              }
            >
              {value.label}
            </Tag>
          </li>
        ))}
        <li>
          {axis.values.length < MAX_VALUES_PER_AXIS ? (
            <ValueChipInput onAdd={(label) => addValue(index, label)} />
          ) : (
            <Text fontSize="xs" color="fg.muted" py={1}>
              {t('pooling.form.variants.axis.valuesLimit', {
                count: MAX_VALUES_PER_AXIS,
              })}
            </Text>
          )}
        </li>
      </Flex>

      <ConfirmDialog
        open={confirmOpen}
        setOpen={setConfirmOpen}
        title={t('pooling.form.variants.axis.remove')}
        description={t('pooling.form.variants.axis.removeConfirm')}
        isActive={false}
        progress={NO_PROGRESS}
        onConfirm={() => {
          removeAxis(index)
          setConfirmOpen(false)
        }}
      />
    </Stack>
  )
}
