import { Stack, Text } from '@chakra-ui/react'
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useState } from 'react'
import type { FieldArrayWithId } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuPlus } from 'react-icons/lu'

import { Button } from '@/components/ui/button'

import type {
  ChecklistItemType,
  ChecklistRequirementDraft,
  ChecklistType,
  EditMaterialFormFormValues,
} from '../types'
import { AddRequirementForm } from './AddRequirementForm'
import { RequirementRow } from './RequirementRow'

type Props = {
  checklistType: ChecklistType
  globalFields: FieldArrayWithId<
    EditMaterialFormFormValues,
    'checklistRequirements'
  >[]
  onMove: (from: number, to: number) => void
  onRemove: (index: number) => void
  onAppend: (item: ChecklistRequirementDraft) => void
}

export function ChecklistSection({
  checklistType,
  globalFields,
  onMove,
  onRemove,
  onAppend,
}: Props) {
  const { t } = useTranslation()
  const [isAdding, setIsAdding] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  )

  // Fields for this section with their global index
  const sectionFields = globalFields
    .map((field, globalIndex) => ({ field, globalIndex }))
    .filter(({ field }) => field.checklistType === checklistType)

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const oldEntry = sectionFields.find((e) => e.field.id === active.id)
    const newEntry = sectionFields.find((e) => e.field.id === over.id)
    if (oldEntry && newEntry) onMove(oldEntry.globalIndex, newEntry.globalIndex)
  }

  const handleAdd = (
    label: string,
    description: string,
    itemType: ChecklistItemType,
    required: boolean
  ) => {
    onAppend({
      label,
      description,
      position: globalFields.length,
      checklistType,
      itemType,
      required,
    })
    setIsAdding(false)
  }

  return (
    <Stack gap={2}>
      {sectionFields.length === 0 && !isAdding && (
        <Text fontSize="sm" color="fg.subtle" py={2} textAlign="center">
          {t('pooling.form.workflows.checklist.emptyState')}
        </Text>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis]}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={sectionFields.map((e) => e.field.id)}
          strategy={verticalListSortingStrategy}
        >
          {sectionFields.map(({ field, globalIndex }, sectionIndex) => (
            <RequirementRow
              key={field.id}
              id={field.id}
              index={globalIndex}
              isFirst={sectionIndex === 0}
              isLast={sectionIndex === sectionFields.length - 1}
              onMoveUp={() => {
                const prev = sectionFields[sectionIndex - 1]
                if (prev) onMove(globalIndex, prev.globalIndex)
              }}
              onMoveDown={() => {
                const next = sectionFields[sectionIndex + 1]
                if (next) onMove(globalIndex, next.globalIndex)
              }}
              onRemove={() => onRemove(globalIndex)}
            />
          ))}
        </SortableContext>
      </DndContext>

      {isAdding ? (
        <AddRequirementForm
          checklistType={checklistType}
          onAdd={handleAdd}
          onCancel={() => setIsAdding(false)}
        />
      ) : (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsAdding(true)}
          alignSelf="flex-start"
          color="fg.muted"
          _hover={{ color: 'fg' }}
        >
          <LuPlus />
          {t('pooling.form.workflows.checklist.addItem')}
        </Button>
      )}
    </Stack>
  )
}
