import { useMutation, useQuery } from '@apollo/client/react'
import { Button, HStack, Text } from '@chakra-ui/react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPause, LuPlay } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { SELECTION_CAP } from '@/components/admin/list/selection/selection'
import type { ListSelectionApi } from '@/components/admin/list/selection/useListSelection'
import { CategorySelect } from '@/components/atoms/Form/Material/CategorySelect'
import { BulkActionBar } from '@/components/molecules/ActionBar/BulkActionBar'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import {
  AdminMaterialDeleteDocument,
  MaterialCategorySelectDocument,
  UpdateMaterialDocument,
} from '@/graphql/api/generated'

import { OperationBatchDialog } from '../operations/OperationBatchDialog'
import {
  appliedRows,
  type OperationRequest,
  type RowOutcome,
} from '../operations/operationPlans'

const M = 'admin:materials.actions'
const NO_PROGRESS = { completed: 0, total: 0, percentage: 0 }

/**
 * The bar of the materials selected across pages and the former list's two bulk actions: the
 * deletion, one material after the other with its progress in the confirmation, and « Appliquer
 * la catégorie », which replaces every category of each material by the one chosen; and
 * « Mettre en pause » / « Publier » through the admin operations (staged, then applied, each
 * material reported, undoable from the toast). The deletion's confirmation is held by the page
 * (`deleteOpen`), so that the palette opens it too.
 */
export function AdminMaterialsBulk({
  selection,
  onChanged,
  deleteOpen,
  onDeleteOpenChange,
}: {
  selection: ListSelectionApi
  onChanged: () => void
  deleteOpen: boolean
  onDeleteOpenChange: (open: boolean) => void
}) {
  const { t } = useTranslation()
  const [deleteMaterial] = useMutation(AdminMaterialDeleteDocument)
  const [updateMaterial] = useMutation(UpdateMaterialDocument)
  const { data: categories } = useQuery(MaterialCategorySelectDocument, {
    variables: { first: 100 },
  })
  const categoryIriBySelectId = useMemo(() => {
    const iris = new Map<string, string>()
    for (const edge of categories?.materialCategories?.edges ?? []) {
      const node = edge?.node
      if (node?.id && node.slug)
        iris.set(node.id, `/material_categories/${node.slug}`)
    }
    return iris
  }, [categories])
  const [categoryId, setCategoryId] = useState('')
  const [assigning, setAssigning] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [progress, setProgress] = useState(NO_PROGRESS)
  const ids = useMemo(
    () => selection.selectedRows.map(({ id }) => id),
    [selection.selectedRows]
  )
  const count = selection.count
  const [statusRequest, setStatusRequest] = useState<OperationRequest | null>(
    null
  )
  const { deselect } = selection
  // The materials done leave the selection when the dialog closes, not at once: emptying the
  // selection closes the bar, which would close the dialog stacked over it before its summary
  // is read.
  const statusApplied = useRef<string[]>([])
  const onStatusApplied = useCallback(
    (outcomes: readonly RowOutcome[]) => {
      statusApplied.current = appliedRows(outcomes).map(
        ({ target }) => target.id
      )
      onChanged()
    },
    [onChanged]
  )
  const closeStatus = useCallback(() => {
    deselect(statusApplied.current)
    statusApplied.current = []
    setStatusRequest(null)
  }, [deselect])
  const requestStatus = (op: OperationRequest['op']) =>
    setStatusRequest({ op, targets: selection.selectedRows })

  const deleteAll = useCallback(async () => {
    if (ids.length === 0) return
    const total = ids.length
    setDeleting(true)
    setProgress({ completed: 0, total, percentage: 0 })
    const done: string[] = []
    try {
      for (const id of ids) {
        await deleteMaterial({ variables: { id } })
        done.push(id)
        setProgress({
          completed: done.length,
          total,
          percentage: Math.round((done.length / total) * 100),
        })
      }
      toast.success(t(`${M}.delete.bulkSuccess`, { count: total }))
      onDeleteOpenChange(false)
    } catch {
      toast.error(t(`${M}.delete.error`))
    } finally {
      // The materials deleted leave the selection; the one refused and the rest stay.
      selection.deselect(done)
      setDeleting(false)
      onChanged()
    }
  }, [ids, deleteMaterial, t, onDeleteOpenChange, selection, onChanged])

  const assignCategory = useCallback(async () => {
    if (ids.length === 0 || !categoryId.trim()) return
    const iri = categoryIriBySelectId.get(categoryId)
    if (!iri) {
      toast.error(t(`${M}.assignCategory.invalidCategory`))
      return
    }
    setAssigning(true)
    try {
      for (const id of ids)
        // Authoritative recategorisation: replaces the whole collection, otherwise secondary
        // categories picked by the owner would survive invisibly behind this single choice.
        await updateMaterial({ variables: { input: { id, categories: [iri] } } })
      toast.success(t(`${M}.assignCategory.success`, { count: ids.length }))
      selection.clear()
      setCategoryId('')
    } catch {
      toast.error(t(`${M}.assignCategory.error`))
    } finally {
      setAssigning(false)
      onChanged()
    }
  }, [ids, categoryId, categoryIriBySelectId, updateMaterial, t, selection, onChanged])

  return (
    <>
      <BulkActionBar
        selectedCount={count}
        selectionLabel={
          selection.offPage > 0
            ? t('admin:list.selection.countOffPage', {
                count,
                offPage: selection.offPage,
              })
            : t('admin:list.selection.count', { count })
        }
        onDelete={() => onDeleteOpenChange(true)}
        isDeleting={deleting}
        onClearSelection={() => {
          selection.clear()
          setCategoryId('')
        }}
        extraActions={
          <HStack gap="2" flexShrink={0}>
            {selection.capReached && (
              <Text fontSize="xs" color="fg.warning">
                {t('admin:list.selection.cap', { cap: SELECTION_CAP })}
              </Text>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => requestStatus('material.publish')}
            >
              <LuPlay aria-hidden />
              {t('admin:operations.row.publish')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              colorPalette="orange"
              onClick={() => requestStatus('material.pause')}
            >
              <LuPause aria-hidden />
              {t('admin:operations.row.pause')}
            </Button>
            <CategorySelect
              value={categoryId}
              onValueChange={setCategoryId}
              emptyOptionLabel={t(`${M}.assignCategory.selectPlaceholder`)}
            />
            <Button
              size="sm"
              variant="solid"
              colorPalette="blue"
              onClick={() => void assignCategory()}
              loading={assigning}
              disabled={!categoryId.trim() || count === 0 || assigning}
            >
              {t(`${M}.assignCategory.button`)}
            </Button>
          </HStack>
        }
      />
      <OperationBatchDialog
        request={statusRequest}
        onClose={closeStatus}
        onApplied={onStatusApplied}
        onUndone={onChanged}
      />
      <ConfirmDialog
        title={t(`${M}.delete.bulkTitle`)}
        description={t(`${M}.delete.bulkDescription`, { count })}
        progressText="global:progress"
        onConfirm={() => void deleteAll()}
        open={deleteOpen}
        setOpen={(open) => !deleting && onDeleteOpenChange(open)}
        isActive={deleting}
        progress={progress}
      />
    </>
  )
}
