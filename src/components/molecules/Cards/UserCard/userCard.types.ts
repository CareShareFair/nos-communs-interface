import { CardRootProps } from '@chakra-ui/react'
import { ReactNode } from 'react'

import {
  AvatarFan__UserFragment,
  UserCard__UserFragment,
} from '@/graphql/api/generated'

export type Props = {
  user: UserCard__UserFragment
  otherUsers?: AvatarFan__UserFragment[]
  permission?: string
  borderRadius?: number
  actions?: ReactNode | undefined
} & CardRootProps
