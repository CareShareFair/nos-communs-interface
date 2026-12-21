import { ComboboxRootProps } from '@chakra-ui/react'
import { Control } from 'react-hook-form'

import {
  EditMaterialFormFormValues,
  IRI,
} from '@/components/molecules/Form/Pooling/Material/types'

export type UserListFormProps = {
  control: Control<EditMaterialFormFormValues, string>
  options: IRI<'user_lists', string>[]
} & Omit<ComboboxRootProps<string>, 'collection'>
