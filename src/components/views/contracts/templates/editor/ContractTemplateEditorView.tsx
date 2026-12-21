import {
  Box,
  Grid,
  GridItem,
  Stack,
  Text,
  useBreakpointValue,
} from '@chakra-ui/react'
import React, { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { HubPage } from '@/components/templates/Hub/HubPage'
import { useHubWideLayout } from '@/components/templates/Hub/hubWideLayout'
import { emptyArticle } from '@/domain/contracts/templates/contractTemplateDraft'
import { useContractTemplatesFeature } from '@/hooks/featureFlags'
import {
  CommunitiesRoutes,
  ContractTemplatesRoutes,
  NetworksRoutes,
} from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate, useParams } from '@/routing'

import { ArticleLibraryDialog } from './ArticleLibraryDialog'
import { ArticlePane } from './ArticlePane'
import { ArticlesList } from './ArticlesList'
import { ContractTemplateEditorHeader } from './ContractTemplateEditorHeader'
import { DocumentSettingsAside } from './DocumentSettingsAside'
import { ContractDocumentPreview } from './preview/ContractDocumentPreview'
import { useTemplatePreview } from './preview/useTemplatePreview'
import { UnsavedChangesGuard } from './UnsavedChangesGuard'
import { useLockPageScroll } from './useLockPageScroll'
import { useRemainingHeight } from './useRemainingHeight'
import { useContractTemplateEditor } from './useContractTemplateEditor'
import { useContractTemplateVariables } from './useContractTemplateVariables'

export type ContractTemplateEditorScope = 'network' | 'circle'

/**
 * The template editor, shared by network- and community-owned templates: document settings
 * and articles on the left, the open article in the middle, the live preview on the right.
 * The owner is read from the template; `scope` only decides where the back link goes.
 */
export const ContractTemplateEditorView = ({
  scope,
}: {
  scope: ContractTemplateEditorScope
}) => {
  const { t } = useTranslation()
  const { slug, templateId } = useParams<{ slug: string; templateId: string }>()
  const navigate = useNavigate()
  const enabled = useContractTemplatesFeature()

  if (!slug || !templateId) {
    throw new Error('slug and templateId are required')
  }

  const templateIri = generatePath(ContractTemplatesRoutes.IRI, {
    id: templateId,
  })
  const editor = useContractTemplateEditor(templateIri)
  const { variables, byKey } = useContractTemplateVariables(editor.draft.locale)
  const preview = useTemplatePreview(
    templateIri,
    editor.draft,
    editor.sampleKey,
    editor.selectedPosition
  )
  const missingVariables = preview.missingRequiredKeys
    .map((key) => byKey.get(key))
    .filter((variable): variable is NonNullable<typeof variable> =>
      Boolean(variable)
    )
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [pendingRemove, setPendingRemove] = useState<string | null>(null)
  const [leaveTo, setLeaveTo] = useState<string | null>(null)
  // One article hovered at a time, in the list or in the preview: both outline it.
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const keyAt = (position: number | null) =>
    position === null ? null : (editor.draft.articles[position]?.key ?? null)
  const hoveredIndex = editor.draft.articles.findIndex(
    (article) => article.key === hoveredKey
  )

  // A workspace: the whole width, and columns that fill the screen and scroll on their own.
  useHubWideLayout()
  const gridRef = useRef<HTMLDivElement>(null)
  const ready = Boolean(enabled && editor.template && !editor.loading)
  const { height: columnsHeight, fits } = useRemainingHeight(gridRef, ready)
  const sideBySide = useBreakpointValue({ base: false, xl: true }) ?? false
  useLockPageScroll(ready && sideBySide && fits)

  if (!enabled) return null
  if (editor.error) return t('global:error')
  if (editor.loading || !editor.template) return <FullScreenLoader />

  const backTo =
    scope === 'network'
      ? {
          label: t('networks.edit.documents.title'),
          to: generatePath(NetworksRoutes.SettingsDocuments, { slug }),
        }
      : {
          label: t('hub.nav.bookingDocuments'),
          to: generatePath(CommunitiesRoutes.SettingsBookingDocuments, {
            slug,
          }),
        }

  return (
    <HubPage
      title={editor.draft.name || t('contracts.templates.editor.title')}
      hideHeading
    >
      <UnsavedChangesGuard dirty={editor.dirty} onLeaveRequest={setLeaveTo} />
      <Stack
        gap={0}
        // The workspace takes back the page padding, down to the bottom edge of the window.
        mx={{ base: -4, md: -6 }}
        mt={{ base: -4, md: -6 }}
        mb={{ base: -4, md: -6 }}
      >
        <Box>
          <ContractTemplateEditorHeader
            scope={scope}
            backTo={backTo}
            name={editor.draft.name}
            onNameChange={(name) =>
              editor.dispatch({ type: 'patchDocument', patch: { name } })
            }
            isPublished={editor.template.isPublished}
            hasUnpublishedChanges={editor.template.hasUnpublishedChanges}
            missingRequiredCount={preview.missingRequiredKeys.length}
            revision={editor.template.revision}
            dirty={editor.dirty}
            saving={editor.saving}
            publishing={editor.publishing}
            previewPending={editor.previewPending}
            onSave={() => void editor.save()}
            onPublish={() => void editor.publish()}
            onPreviewPdf={() => void editor.openPdfPreview()}
          />
        </Box>

        <Grid
          ref={gridRef}
          // minmax(0, …): the A4 preview iframe keeps its 794px layout width under the scale.
          // The preview gets the largest share of the width.
          templateColumns={{
            base: 'minmax(0, 1fr)',
            xl: '300px minmax(0, 1fr) minmax(0, 1fr)',
            '2xl': '320px minmax(0, 1fr) minmax(0, 1.25fr)',
          }}
          h={{ xl: columnsHeight ? `${columnsHeight}px` : 'auto' }}
          gap={0}
          alignItems="stretch"
        >
          <GridItem
            borderRightWidth={{ xl: '1px' }}
            bg="bg.subtle"
            p={4}
            minW={0}
            minH={0}
            overflowY={{ xl: 'auto' }}
            overscrollBehavior={{ xl: 'contain' }}
          >
            <Stack gap={8}>
              {/* The articles first: they are what the author moves between. */}
              <ArticlesList
                articles={editor.draft.articles}
                selectedKey={editor.selectedKey}
                hoveredKey={hoveredKey}
                onSelect={editor.setSelectedKey}
                onHoverChange={setHoveredKey}
                onMove={(from, to) =>
                  editor.dispatch({ type: 'move', from, to })
                }
                onAddEmpty={() => {
                  const article = emptyArticle(
                    t('contracts.templates.editor.articles.newTitle')
                  )
                  editor.dispatch({ type: 'insert', article })
                  editor.setSelectedKey(article.key)
                }}
                onOpenLibrary={() => setLibraryOpen(true)}
              />
              <DocumentSettingsAside
                draft={editor.draft}
                onPatch={(patch) =>
                  editor.dispatch({ type: 'patchDocument', patch })
                }
              />
            </Stack>
          </GridItem>

          <GridItem
            p={{ base: 4, md: 5 }}
            minW={0}
            minH={0}
            overflowY={{ xl: 'auto' }}
            overscrollBehavior={{ xl: 'contain' }}
            // The open article fills the column: its editor grows down to the bottom.
            display="flex"
            flexDirection="column"
          >
            {editor.selectedArticle && editor.selectedPosition !== null ? (
              <ArticlePane
                article={editor.selectedArticle}
                position={editor.selectedPosition}
                variables={variables}
                missingVariables={missingVariables}
                onPatch={(patch) =>
                  editor.dispatch({
                    type: 'patchArticle',
                    key: editor.selectedArticle!.key,
                    patch,
                  })
                }
                onDuplicate={() =>
                  editor.dispatch({
                    type: 'duplicate',
                    key: editor.selectedArticle!.key,
                  })
                }
                onRemove={() => setPendingRemove(editor.selectedArticle!.key)}
              />
            ) : (
              <Text color="fg.muted">
                {t('contracts.templates.editor.articles.selectOne')}
              </Text>
            )}
          </GridItem>

          <GridItem
            borderLeftWidth={{ xl: '1px' }}
            bg="bg.subtle"
            p={4}
            minW={0}
            minH={0}
          >
            <ContractDocumentPreview
              html={preview.html}
              loading={preview.loading}
              stale={preview.stale}
              sampleKey={editor.sampleKey}
              onSampleChange={editor.setSampleKey}
              hoveredPosition={hoveredIndex === -1 ? null : hoveredIndex}
              onHoverArticle={(position) => setHoveredKey(keyAt(position))}
              onSelectArticle={(position) => {
                const key = keyAt(position)
                if (key) editor.setSelectedKey(key)
              }}
            />
          </GridItem>
        </Grid>
      </Stack>

      <ArticleLibraryDialog
        open={libraryOpen}
        onOpenChange={setLibraryOpen}
        locale={editor.draft.locale}
        presentLocks={editor.draft.articles
          .map((a) => a.lock)
          .filter((lock): lock is string => Boolean(lock))}
        onInsert={(article) => {
          editor.dispatch({ type: 'insert', article })
          editor.setSelectedKey(article.key)
        }}
      />

      <ConfirmDialog
        open={pendingRemove !== null}
        setOpen={(open) => {
          if (!open) setPendingRemove(null)
        }}
        title={t('contracts.templates.editor.articles.removeTitle')}
        description={t('contracts.templates.editor.articles.removeDescription')}
        confirmColorPalette="red"
        isActive={false}
        progress={{ completed: 0, total: 1, percentage: 0 }}
        onConfirm={() => {
          if (pendingRemove)
            editor.dispatch({ type: 'remove', key: pendingRemove })
          setPendingRemove(null)
        }}
      />

      <ConfirmDialog
        open={leaveTo !== null}
        setOpen={(open) => {
          if (!open) setLeaveTo(null)
        }}
        title={t('contracts.templates.editor.unsavedDialog.title')}
        description={t('contracts.templates.editor.unsavedDialog.description')}
        confirmLabelKey="contracts.templates.editor.unsavedDialog.leave"
        confirmColorPalette="red"
        isActive={false}
        progress={{ completed: 0, total: 1, percentage: 0 }}
        onConfirm={() => {
          const to = leaveTo
          setLeaveTo(null)
          if (to) navigate(to)
        }}
      />
    </HubPage>
  )
}
