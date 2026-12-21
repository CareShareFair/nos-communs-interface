import { Control, Path, RegisterOptions } from 'react-hook-form'

export type OwnershipMaterialOption =
  | {
      value: string
      label: string
      logoUrl?: string
      depth?: number
      disabled?: boolean
    }
  | {
      value: string
      label: string
      plan: string
      logoUrl?: string
      depth?: number
      disabled?: boolean
    }

export type OwnershipMaterialFormProps<
  TFormValues extends Record<string, unknown>,
> = {
  inputName: 'mainOwnership' | 'ownerships'
  options?: OwnershipMaterialOption[]
  isMulti?: boolean
  control?: Control<TFormValues>
  rules?: RegisterOptions<TFormValues, Path<TFormValues>>
}
