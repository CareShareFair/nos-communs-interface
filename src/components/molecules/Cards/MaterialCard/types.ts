import { CardRootProps } from '@chakra-ui/react'
import { ReactNode } from 'react'

import {
  MaterialCard__MaterialFragment,
  MaterialOwnerCard_CircleFragment,
  MaterialOwnerCard_UserFragment,
} from '@/graphql/api/generated'

export type MaterialCardProps = {
  material: MaterialCard__MaterialFragment
  disabled?: boolean
  /** No link to detail page (preview in dialog). */
  previewMode?: boolean
  /**
   * No `<Link>` to the material show page (e.g. list uses SelectableCard for navigation + separate overlay menu).
   */
  omitRouterLink?: boolean
  /** Placed inside FluidCard so it scales with hover animation (e.g. my-materials actions menu). */
  trailingAction?: ReactNode
} & CardRootProps

export type MaterialCardOwnerInfo = {
  name: string
  title: string
  city?: string
  picture?: string
}

// guard
export const isMainOwnerUser = (obj: {
  id: string
}): obj is MaterialOwnerCard_UserFragment => obj.id.startsWith('/users/')
export const isMainOwnerCircle = (obj: {
  id: string
}): obj is MaterialOwnerCard_CircleFragment => obj.id.startsWith('/circles/')
