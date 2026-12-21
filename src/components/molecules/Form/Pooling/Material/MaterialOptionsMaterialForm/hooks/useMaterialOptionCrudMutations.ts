import { useMutation } from '@apollo/client/react'

import {
  CreateMaterialOptionAccessoryItemDocument,
  CreateMaterialOptionBasicItemDocument,
  CreateMaterialOptionConsumableItemDocument,
  DeleteMaterialOptionAccessoryItemDocument,
  DeleteMaterialOptionBasicItemDocument,
  DeleteMaterialOptionConsumableItemDocument,
  UpdateMaterialOptionAccessoryItemDocument,
  UpdateMaterialOptionBasicItemDocument,
  UpdateMaterialOptionConsumableItemDocument,
} from '@/graphql/api/generated'

type Args = {
  refetchAddons: () => void
  onMutationError: (err: unknown) => void
}

export function useMaterialOptionCrudMutations({
  refetchAddons,
  onMutationError,
}: Args) {
  const [createBasic, { loading: creatingBasic }] = useMutation(
    CreateMaterialOptionBasicItemDocument,
    { onCompleted: refetchAddons, onError: onMutationError }
  )
  const [createConsumable, { loading: creatingConsumable }] = useMutation(
    CreateMaterialOptionConsumableItemDocument,
    { onCompleted: refetchAddons, onError: onMutationError }
  )
  const [createAccessory, { loading: creatingAccessory }] = useMutation(
    CreateMaterialOptionAccessoryItemDocument,
    { onCompleted: refetchAddons, onError: onMutationError }
  )
  const [updateBasic, { loading: updatingBasic }] = useMutation(
    UpdateMaterialOptionBasicItemDocument,
    { onCompleted: refetchAddons, onError: onMutationError }
  )
  const [updateConsumable, { loading: updatingConsumable }] = useMutation(
    UpdateMaterialOptionConsumableItemDocument,
    { onCompleted: refetchAddons, onError: onMutationError }
  )
  const [updateAccessory, { loading: updatingAccessory }] = useMutation(
    UpdateMaterialOptionAccessoryItemDocument,
    { onCompleted: refetchAddons, onError: onMutationError }
  )
  const [deleteBasic, { loading: deletingBasic }] = useMutation(
    DeleteMaterialOptionBasicItemDocument,
    { onCompleted: refetchAddons }
  )
  const [deleteConsumable, { loading: deletingConsumable }] = useMutation(
    DeleteMaterialOptionConsumableItemDocument,
    { onCompleted: refetchAddons }
  )
  const [deleteAccessory, { loading: deletingAccessory }] = useMutation(
    DeleteMaterialOptionAccessoryItemDocument,
    { onCompleted: refetchAddons }
  )

  const creating = creatingBasic || creatingConsumable || creatingAccessory
  const updating = updatingBasic || updatingConsumable || updatingAccessory
  const deleting = deletingBasic || deletingConsumable || deletingAccessory

  return {
    createBasic,
    createConsumable,
    createAccessory,
    updateBasic,
    updateConsumable,
    updateAccessory,
    deleteBasic,
    deleteConsumable,
    deleteAccessory,
    creating,
    updating,
    deleting,
  }
}
