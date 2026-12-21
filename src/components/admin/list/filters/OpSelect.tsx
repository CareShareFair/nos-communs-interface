import { useTranslation } from 'react-i18next'

import { Field } from '@/components/ui/field'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'

import type { ListOp } from '../core/listSpec'

/**
 * The condition of a clause ("est", "n'est pas", "contient"…). Shown only when the field offers
 * more than one operator: a single choice is no choice, and stays out of the way.
 */
export function OpSelect({
  ops,
  value,
  onChange,
  labelFor,
}: {
  ops: readonly ListOp[]
  value: ListOp
  onChange: (op: ListOp) => void
  /** The words of an operator, when the field's type has better ones than the defaults. */
  labelFor?: (op: ListOp) => string
}) {
  const { t } = useTranslation()
  if (ops.length < 2) return null

  return (
    <Field label={t('admin:list.filter.condition')}>
      <NativeSelectRoot size="sm">
        <NativeSelectField
          value={value}
          onChange={(event) => onChange(event.target.value as ListOp)}
        >
          {ops.map((op) => (
            <option key={op} value={op}>
              {labelFor ? labelFor(op) : t(`admin:list.ops.${op}`)}
            </option>
          ))}
        </NativeSelectField>
      </NativeSelectRoot>
    </Field>
  )
}
