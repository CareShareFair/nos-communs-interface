import { useState } from 'react'
import { useFieldArray, useFormContext } from 'react-hook-form'

import { EditMaterialFormFormValues, MaterialInstanceDraft } from '../../types'

/**
 * Wiring for the units-mode instance list: the field array itself, the
 * "add N units" footer control, and unit removal (respecting the
 * `deletable` flag coming from the backend).
 */
export function useUnitsDraft(material?: { slug?: string | null }) {
  const { control, watch } = useFormContext<EditMaterialFormFormValues>()

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'instancesDraft',
  })
  const instances = watch('instancesDraft') || []

  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [addCount, setAddCount] = useState(1)

  const addInstances = (count: number) => {
    const n = Math.max(1, Math.min(100, Math.floor(count)))
    const slug = material?.slug || ''
    for (let i = 0; i < n; i++) {
      const nextNumber = instances.length + i + 1
      const instance: MaterialInstanceDraft = {
        serialNumber: slug ? `${slug}-${nextNumber}` : '',
        status: 'active',
        location: '',
        preciseLocation: '',
      }
      append(instance)
    }
    setAddCount(1)
  }

  const handleMenuAction = (index: number, key: string) => {
    if (key === 'edit') {
      setEditingIndex(index)
    } else if (key === 'delete') {
      const node = instances[index]
      const isPersistedInstance = Boolean(node?.id)
      const deletable = node?.deletable !== false
      if (!isPersistedInstance || deletable) {
        remove(index)
      }
    }
  }

  return {
    fields,
    instances,
    editingIndex,
    setEditingIndex,
    addCount,
    setAddCount,
    addInstances,
    handleMenuAction,
  }
}
