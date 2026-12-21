import { Badge } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { JOURNAL_ORIGINS } from './adminOperationsApi'

const PALETTES: Record<string, string> = {
  manual: 'gray',
  assistant: 'purple',
  mcp: 'blue',
  rule: 'orange',
}

/** « manuel », « assistant », « MCP » or « règle »; a newer origin is shown as the server names it. */
export function OriginBadge({ origin }: { origin: string }) {
  const { t } = useTranslation()
  const known = (JOURNAL_ORIGINS as readonly string[]).includes(origin)
  return (
    <Badge size="sm" colorPalette={PALETTES[origin] ?? 'gray'}>
      {known ? t(`admin:journal.origins.${origin}`) : origin}
    </Badge>
  )
}
