import { ReactNode } from 'react'

import { ChatBubble__MessageFragment } from '@/graphql/api/generated'

export type ChatBubbleProps = {
  item: ChatBubble__MessageFragment
  actions: ReactNode[]
}
