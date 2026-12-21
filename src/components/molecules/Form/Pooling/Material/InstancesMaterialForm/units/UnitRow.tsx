import { Input, Table, Text } from '@chakra-ui/react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuPencil, LuTrash2 } from 'react-icons/lu'

import { ThreeDotsMenu } from '@/components/atoms/Menu/ThreeDotsMenu'
import { Tooltip } from '@/components/ui/tooltip'

import { EditMaterialFormFormValues, MaterialInstanceDraft } from '../../types'
import type { VariantAxisDraft } from '../variants/variantsFormUtils'
import { UnitStatusSelect } from './UnitStatusSelect'
import { UnitVariantSelect } from './UnitVariantSelect'

interface UnitRowProps {
  index: number
  node?: MaterialInstanceDraft
  axes: VariantAxisDraft[]
  onMenuAction: (index: number, key: string) => void
}

/** One unit: serial number, its value on each variant axis, status, menu. */
export const UnitRow = ({ index, node, axes, onMenuAction }: UnitRowProps) => {
  const { t } = useTranslation()
  const { register } = useFormContext<EditMaterialFormFormValues>()
  const isPersistedInstance = Boolean(node?.id)
  const bookingUsageCount = node?.bookingUsageCount || 0
  const deletable = node?.deletable !== false
  const canDelete = !isPersistedInstance || deletable

  return (
    <Table.Row>
      <Table.Cell textAlign="center">
        <Text fontSize="xs" color="fg.muted" fontWeight="medium">
          {index + 1}
        </Text>
      </Table.Cell>
      <Table.Cell>
        <Input
          size="xs"
          variant="flushed"
          {...register(`instancesDraft.${index}.serialNumber`)}
          placeholder={t(
            'pooling.form.options.instances.serialNumberPlaceholder'
          )}
        />
      </Table.Cell>
      {axes.map((axis) => (
        <Table.Cell key={axis.axisId ?? axis.name}>
          <UnitVariantSelect
            index={index}
            axis={axis}
            ariaLabel={t('pooling.form.variants.units.selectLabel', {
              axis: axis.name,
              index: index + 1,
            })}
          />
        </Table.Cell>
      ))}
      <Table.Cell>
        <UnitStatusSelect index={index} status={node?.status} />
      </Table.Cell>
      <Table.Cell textAlign="center">
        <ThreeDotsMenu
          ariaLabel={t('pooling.form.options.instances.actions')}
          onSelect={(key) => onMenuAction(index, key)}
          buttons={[
            {
              key: 'edit',
              label: t('pooling.form.options.instances.edit'),
              icon: <LuPencil />,
            },
            ...(canDelete
              ? [
                  {
                    key: 'delete',
                    label: t('pooling.form.options.instances.remove'),
                    icon: <LuTrash2 />,
                    destructive: true,
                  },
                ]
              : [
                  {
                    key: 'delete-blocked',
                    label: (
                      <Tooltip
                        content={t(
                          'pooling.form.options.instances.deleteBlockedTooltip',
                          { count: bookingUsageCount }
                        )}
                        showArrow
                      >
                        <Text as="span" color="fg.subtle">
                          {t('pooling.form.options.instances.remove')}
                        </Text>
                      </Tooltip>
                    ),
                    icon: <LuTrash2 />,
                    destructive: true,
                  },
                ]),
          ]}
        />
      </Table.Cell>
    </Table.Row>
  )
}
