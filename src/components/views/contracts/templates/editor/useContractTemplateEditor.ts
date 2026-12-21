import { useMutation, useQuery } from '@apollo/client/react'
import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  type TemplateDraft,
  draftFromTemplate,
  draftReducer,
  isDraftDirty,
  toDraftPayload,
  toUpdateInput,
  withPartiesVariables,
} from '@/domain/contracts/templates/contractTemplateDraft'
import { useContractTemplatePdfPreview } from '@/domain/contracts/templates/useContractTemplatePdfPreview'
import {
  ContractArticleLibraryDocument,
  ContractTemplateEditorDocument,
  PublishContractTemplateDocument,
  UpdateContractTemplateDocument,
} from '@/graphql/api/generated'

const EMPTY: TemplateDraft = {
  name: '',
  locale: 'fr',
  term: '',
  title: '',
  subtitle: null,
  reportTitle: null,
  showNetworkLogo: true,
  showCommunityLogo: false,
  articles: [],
}

/**
 * The editor's state: the server copy, the working draft, which article is open, and the
 * save / publish / preview actions. Saving is explicit (V1): the draft lives here, never in
 * the Apollo cache, and the query is network-only so a stale persisted cache cannot reopen
 * an old draft over a newer one.
 */
export function useContractTemplateEditor(templateIri: string) {
  const { t } = useTranslation()
  const query = useQuery(ContractTemplateEditorDocument, {
    variables: { id: templateIri },
    fetchPolicy: 'network-only',
  })
  const template = query.data?.contractTemplate ?? null

  const [loaded, setLoaded] = useState<TemplateDraft>(EMPTY)
  const [draft, dispatch] = useReducer(draftReducer, EMPTY)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [sampleKey, setSampleKey] = useState('contract_insurance_deposit')
  const library = useQuery(ContractArticleLibraryDocument, {
    variables: { locale: template?.locale ?? 'fr' },
    skip: !template,
  })
  const standardPartiesBody =
    library.data?.contractArticleLibraryEntries?.find(
      (entry) => entry?.lock?.toLowerCase() === 'parties'
    )?.body ?? null

  useEffect(() => {
    if (!template) return
    const next = draftFromTemplate(template)
    setLoaded(next)
    dispatch({ type: 'reset', draft: next })
    setSelectedKey((current) =>
      current && next.articles.some((a) => a.key === current)
        ? current
        : (next.articles[0]?.key ?? null)
    )
  }, [template])

  // An older parties article gets the standard parties to edit; this shows as unsaved changes.
  useEffect(() => {
    if (!standardPartiesBody) return
    const upgraded = withPartiesVariables(loaded, standardPartiesBody)
    if (upgraded === loaded) return
    // A patch, not a reset: nothing typed while the library loaded is lost.
    upgraded.articles.forEach((article, index) => {
      if (article !== loaded.articles[index])
        dispatch({
          type: 'patchArticle',
          key: article.key,
          patch: { body: article.body },
        })
    })
  }, [loaded, standardPartiesBody])

  const dirty = useMemo(() => isDraftDirty(loaded, draft), [loaded, draft])
  const selectedArticle =
    draft.articles.find((a) => a.key === selectedKey) ?? null
  const selectedPosition = selectedArticle
    ? draft.articles.indexOf(selectedArticle)
    : null

  const [updateMutation, { loading: saving }] = useMutation(
    UpdateContractTemplateDocument
  )
  const [publishMutation, { loading: publishing }] = useMutation(
    PublishContractTemplateDocument
  )

  const save = useCallback(async (): Promise<boolean> => {
    try {
      const result = await updateMutation({
        variables: { input: toUpdateInput(templateIri, draft) },
      })
      const saved = result.data?.updateContractTemplate?.contractTemplate
      if (!saved) throw new Error('no template')
      const next = draftFromTemplate(saved)
      setLoaded(next)
      // Keep the user's selection: articles created in this session get their server id now.
      const selectedIndex = selectedPosition
      dispatch({ type: 'reset', draft: next })
      if (selectedIndex !== null)
        setSelectedKey(next.articles[selectedIndex]?.key ?? null)
      toast.success(t('toasts:contracts.templates.saved'))
      return true
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : t('toasts:contracts.templates.saveError')
      )
      return false
    }
  }, [draft, selectedPosition, t, templateIri, updateMutation])

  const publish = useCallback(async () => {
    if (dirty) {
      const ok = await save()
      if (!ok) return
    }
    try {
      await publishMutation({ variables: { input: { id: templateIri } } })
      toast.success(t('toasts:contracts.templates.published'))
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : t('toasts:contracts.templates.publishError')
      )
    }
  }, [dirty, publishMutation, save, t, templateIri])

  const { previewPdf, previewPending } = useContractTemplatePdfPreview()
  const openPdfPreview = useCallback(
    () =>
      previewPdf({
        template: templateIri,
        draft: toDraftPayload(draft),
        sampleKey,
        locale: draft.locale,
      }),
    [draft, previewPdf, sampleKey, templateIri]
  )

  return {
    loading: query.loading && !template,
    error: query.error,
    template,
    draft,
    dispatch,
    dirty,
    selectedKey,
    setSelectedKey,
    selectedArticle,
    selectedPosition,
    sampleKey,
    setSampleKey,
    save,
    saving,
    publish,
    publishing,
    openPdfPreview,
    previewPending,
  }
}
