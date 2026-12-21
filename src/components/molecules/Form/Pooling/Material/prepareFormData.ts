import {
  CreateMaterialInput,
  UpdateMaterialInput,
} from '@/graphql/api/generated'

export const prepareFormData = <
  T extends UpdateMaterialInput | CreateMaterialInput,
>(
  otherValues: T,
  userLists?: Array<{ value?: string }>
) => {
  return {
    ...otherValues,
    ...(userLists && {
      userLists: userLists.map((u) => u.value),
    }),
  }
}
