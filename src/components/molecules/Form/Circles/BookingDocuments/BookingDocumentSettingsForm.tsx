import { useMutation } from '@apollo/client/react'
import { Box, Separator, Stack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { FaSave } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Button } from '@/components/ui/button'
import { FormSection } from '@/components/ui/form-section'
import { useContractTemplatePdfPreview } from '@/domain/contracts/templates/useContractTemplatePdfPreview'
import {
  BookingContractTemplateSource,
  CircleOwnContractTemplatesDocument,
  type ContractTemplate__SummaryFragment,
  DuplicateContractTemplateDocument,
} from '@/graphql/api/generated'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate } from '@/routing'
import { extractIdFromIri } from '@/utils/extractIdFromIri'

import { BookingDocumentModeCards } from './BookingDocumentModeCards'
import { CommunitySignatoriesBlock } from './CommunitySignatoriesBlock'
import { TemplateSourceCards } from './TemplateSourceCards'
import { TemplateSourceExternalPanel } from './TemplateSourceExternalPanel'
import {
  TemplateSourceCustomPanel,
  TemplateSourceNetworkPanel,
  TemplateSourceStandardPanel,
} from './TemplateSourcePanels'
import { useBookingDocumentSettingsForm } from './useBookingDocumentSettingsForm'

/**
 * "Documents de réservation". Behind the rollout flag: the community's signatories (who also
 * decide the document kind: someone signs, a contract; nobody, a report), then the template
 * source. Without the flag: the document kind only. One Save for the page.
 */
export const BookingDocumentSettingsForm = ({ slug }: { slug: string }) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const form = useBookingDocumentSettingsForm(slug)
  const { previewPdf } = useContractTemplatePdfPreview()
  // The new own template must be listed when coming back from its editor.
  const [duplicate, { loading: duplicating }] = useMutation(
    DuplicateContractTemplateDocument,
    {
      refetchQueries: [CircleOwnContractTemplatesDocument],
    }
  )

  if (form.error) return t('global:error')
  if (form.loading || !form.circle) return <FullScreenLoader />

  const { watch, setValue, handleSubmit } = form.methods
  const source = watch('contractTemplateSource')
  const hasFeature = form.circle.hasContractTemplatesFeature

  const openEditor = (template: ContractTemplate__SummaryFragment) =>
    navigate(
      generatePath(CommunitiesRoutes.SettingsBookingDocumentTemplate, {
        slug,
        templateId: extractIdFromIri(template.id),
      })
    )

  const createCustom = async (
    from: { source: string } | { fromPlatformStandard: true }
  ) => {
    try {
      const result = await duplicate({
        variables: {
          input: { targetCircle: form.circleIri, ...from },
        },
      })
      const created = result.data?.duplicateContractTemplate?.contractTemplate
      if (!created) throw new Error('no template')
      toast.success(t('toasts:contracts.templates.duplicated'))
      openEditor(created)
    } catch {
      toast.error(t('toasts:contracts.templates.duplicateError'))
    }
  }

  const networkDefault =
    form.networkTemplates.find((template) => template.isDefault) ?? null

  return (
    <Box asChild w="full">
      <form onSubmit={handleSubmit(form.submit)}>
        <Stack gap={10}>
          {form.templatesEnabled ? (
            <>
              {/* The signatories decide the document: a contract they sign, or an unsigned report. */}
              <FormSection
                title={t(
                  'communities.settings.bookingDocuments.signatories.title'
                )}
                description={t(
                  'communities.settings.bookingDocuments.signatories.intro'
                )}
              >
                <CommunitySignatoriesBlock
                  circleName={form.circle.name}
                  candidates={form.candidates}
                  loading={false}
                  value={watch('signatories')}
                  onChange={(value) =>
                    setValue('signatories', value, { shouldDirty: true })
                  }
                />
              </FormSection>
              <Separator />
              <FormSection
                title={t(
                  'communities.settings.bookingDocuments.template.title'
                )}
                description={t(
                  'communities.settings.bookingDocuments.template.intro'
                )}
              >
                <Stack gap={5} w="full">
                  <TemplateSourceCards
                    value={source}
                    onChange={(next) =>
                      setValue('contractTemplateSource', next, {
                        shouldDirty: true,
                      })
                    }
                    hasEligibleNetwork={form.eligibleNetworks.length > 0}
                    hasFeature={hasFeature}
                  />
                  {source === BookingContractTemplateSource.Network && (
                    <TemplateSourceNetworkPanel
                      networks={form.eligibleNetworks}
                      networkIri={form.effectiveNetworkIri}
                      onNetworkChange={(iri) =>
                        setValue('contractTemplateNetwork', iri, {
                          shouldDirty: true,
                        })
                      }
                      templates={form.networkTemplates}
                      templateIri={watch('contractTemplate')}
                      onTemplateChange={(iri) =>
                        setValue('contractTemplate', iri, { shouldDirty: true })
                      }
                      onPreview={(template) =>
                        void previewPdf({ template: template.id })
                      }
                    />
                  )}
                  {source ===
                    BookingContractTemplateSource.PlatformStandard && (
                    <TemplateSourceStandardPanel
                      onPreview={() => void previewPdf({})}
                    />
                  )}
                  {source === BookingContractTemplateSource.Custom &&
                    hasFeature && (
                      <TemplateSourceCustomPanel
                        templates={form.ownTemplates}
                        templateIri={watch('contractTemplate')}
                        onTemplateChange={(iri) =>
                          setValue('contractTemplate', iri, {
                            shouldDirty: true,
                          })
                        }
                        canCreateFromNetwork={networkDefault !== null}
                        onCreateFromNetwork={() =>
                          networkDefault &&
                          void createCustom({ source: networkDefault.id })
                        }
                        onCreateFromStandard={() =>
                          void createCustom({ fromPlatformStandard: true })
                        }
                        creating={duplicating}
                        onEdit={openEditor}
                        onPreview={(template) =>
                          void previewPdf({ template: template.id })
                        }
                      />
                    )}
                  {source === BookingContractTemplateSource.External &&
                    hasFeature && (
                      <TemplateSourceExternalPanel
                        reportMode={watch('signatories').length === 0}
                      />
                    )}
                </Stack>
              </FormSection>
            </>
          ) : (
            <FormSection
              title={t('networks.edit.bookingDocuments.mode.title')}
              description={t('networks.edit.bookingDocuments.mode.intro')}
            >
              <BookingDocumentModeCards
                value={watch('bookingDocumentMode')}
                onChange={(mode) =>
                  setValue('bookingDocumentMode', mode, { shouldDirty: true })
                }
              />
            </FormSection>
          )}

          <Button
            type="submit"
            colorPalette="brand"
            loading={form.saving}
            disabled={form.saving}
            alignSelf={{ base: 'stretch', md: 'flex-start' }}
          >
            <FaSave />
            {t('global:save')}
          </Button>
        </Stack>
      </form>
    </Box>
  )
}
