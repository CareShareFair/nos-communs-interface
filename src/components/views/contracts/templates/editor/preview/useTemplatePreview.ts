import { useQuery } from '@apollo/client/react'
import { useEffect, useRef, useState } from 'react'

import {
  type TemplateDraft,
  toDraftPayload,
} from '@/domain/contracts/templates/contractTemplateDraft'
import { ContractTemplatePreviewDocument } from '@/graphql/api/generated'

const DEBOUNCE_MS = 400

/**
 * The live preview: the back renders the current draft with a sample booking, through the very
 * renderer that prints the PDF. Debounced so typing does not flood the API; the previous HTML
 * stays on screen while the next one loads.
 */
export function useTemplatePreview(
  templateIri: string,
  draft: TemplateDraft,
  sampleKey: string,
  highlightPosition: number | null
) {
  const [debounced, setDebounced] = useState(draft)

  useEffect(() => {
    const handle = setTimeout(() => setDebounced(draft), DEBOUNCE_MS)
    return () => clearTimeout(handle)
  }, [draft])

  const query = useQuery(ContractTemplatePreviewDocument, {
    variables: {
      template: templateIri,
      draft: toDraftPayload(debounced),
      sampleKey,
      locale: debounced.locale,
      highlightArticlePosition: highlightPosition,
    },
    fetchPolicy: 'no-cache',
    skip: debounced.articles.length === 0,
  })

  // Kept across reloads so the reminder and the publish button do not flicker while typing.
  const lastMissing = useRef<string[] | null>(null)
  const missing =
    query.data?.renderContractTemplatePreview?.missingRequiredVariables
  if (missing)
    lastMissing.current = (missing as unknown[]).filter(
      (key: unknown): key is string => typeof key === 'string'
    )

  return {
    missingRequiredKeys: lastMissing.current ?? [],
    html: query.data?.renderContractTemplatePreview?.html ?? null,
    term: query.data?.renderContractTemplatePreview?.documentTerm ?? null,
    loading: query.loading,
    error: query.error,
    stale: debounced !== draft,
  }
}
