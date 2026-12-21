import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'

import {
  EditMaterialFormFormValues,
  MATERIAL_INSTANCE_STATUSES,
  MaterialInstanceStatus,
} from '../../types'

const STATUS_COLOR_MAP: Record<string, string> = {
  active: '#16a34a',
  maintenance: '#ea580c',
  inactive: '#78716c',
}

interface UnitStatusSelectProps {
  index: number
  status?: MaterialInstanceStatus
}

export const UnitStatusSelect = ({ index, status }: UnitStatusSelectProps) => {
  const { t } = useTranslation()
  const { register } = useFormContext<EditMaterialFormFormValues>()
  const statusColor =
    STATUS_COLOR_MAP[status || 'active'] || STATUS_COLOR_MAP.active

  return (
    <NativeSelectRoot
      size="xs"
      style={{
        color: statusColor,
        borderColor: statusColor,
        borderWidth: '1px',
        borderStyle: 'solid',
        borderRadius: '13px',
        fontWeight: 500,
        backgroundColor: 'transparent',
      }}
    >
      <NativeSelectField
        {...register(`instancesDraft.${index}.status`)}
        items={MATERIAL_INSTANCE_STATUSES.map((s) => ({
          value: s,
          label: t(`pooling.form.options.instances.statusLabels.${s}`),
        }))}
      />
    </NativeSelectRoot>
  )
}
