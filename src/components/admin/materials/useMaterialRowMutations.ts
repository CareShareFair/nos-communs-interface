import { useMutation } from '@apollo/client/react'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  AdminMaterialDeleteDocument,
  ForkAsTemplateMaterialDocument,
} from '@/graphql/api/generated'

import type { OperationRequest } from '../operations/operationPlans'
import type { AdminMaterialListRow } from './adminMaterialListRow'
import { materialStatusRequest } from './materialOperations'

/**
 * « Dupliquer comme modèle » and the confirmed « Supprimer » of a row, with the former list's
 * mutations and messages, and the request of « Mettre en pause » / « Publier » (confirmed by
 * the page's operation dialog). `onChanged` refreshes the list and its counts.
 */
export function useMaterialRowMutations(onChanged: () => void) {
  const { t } = useTranslation()
  const [fork] = useMutation(ForkAsTemplateMaterialDocument)
  const [remove, { loading: deleting }] = useMutation(
    AdminMaterialDeleteDocument
  )
  const [deleteTarget, setDeleteTarget] = useState<AdminMaterialListRow | null>(
    null
  )
  const [statusRequest, setStatusRequest] = useState<OperationRequest | null>(
    null
  )
  const requestStatus = useCallback(
    (row: AdminMaterialListRow) => setStatusRequest(materialStatusRequest(row)),
    []
  )
  const closeStatus = useCallback(() => setStatusRequest(null), [])

  const forkAsTemplate = useCallback(
    async (row: AdminMaterialListRow) => {
      try {
        const result = await fork({ variables: { id: row.id } })
        const material = result.data?.forkAsTemplateMaterial?.material
        if (material) {
          toast.success(
            t('admin:materials.actions.forkAsTemplateSuccess', {
              name: material.name,
            })
          )
          onChanged()
        }
      } catch {
        toast.error(t('admin:materials.actions.forkAsTemplateError'))
      }
    },
    [fork, onChanged, t]
  )

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return
    try {
      await remove({ variables: { id: deleteTarget.id } })
      toast.success(t('admin:materials.actions.delete.success'))
      setDeleteTarget(null)
      onChanged()
    } catch {
      toast.error(t('admin:materials.actions.delete.error'))
    }
  }, [deleteTarget, remove, onChanged, t])

  return {
    forkAsTemplate,
    deleteTarget,
    requestDelete: setDeleteTarget,
    cancelDelete: () => setDeleteTarget(null),
    confirmDelete,
    deleting,
    statusRequest,
    requestStatus,
    closeStatus,
  }
}

export type MaterialRowMutations = ReturnType<typeof useMaterialRowMutations>
