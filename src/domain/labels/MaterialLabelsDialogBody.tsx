import { Box, HStack, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { extractIdFromIri } from '@/utils/extractIdFromIri'

import { LabelDownloadSplitButton } from './LabelDownloadSplitButton'
import { LabelPreview } from './LabelPreview'
import type { LabelSpec } from './labelTypes'
import {
  instanceLabelUrl,
  managementLabelFileName,
  materialLabelFileName,
  materialLabelUrl,
  unitLabelFileName,
  unitsLabelsFileName,
} from './labelUrlsUtils'
import { ManagementLabelColumn } from './ManagementLabelColumn'
import { MaterialUnitLabelRow } from './MaterialUnitLabelRow'
import type { LabelInstanceWithVariants } from './unitLabelSpecUtils'
import { instanceVariantLabel, unitLabelSubtitle } from './unitLabelSpecUtils'
import { useLabelDownload } from './useLabelDownload'

export type LabelInstance = LabelInstanceWithVariants & {
  id: string
  serialNumber?: string | null
}

type MaterialLabelsDialogBodyProps = {
  materialSlug: string
  materialName?: string | null
  instances: LabelInstance[]
  showUnits: boolean
}

export const MaterialLabelsDialogBody = ({
  materialSlug,
  materialName,
  instances,
  showUnits,
}: MaterialLabelsDialogBodyProps) => {
  const { t } = useTranslation()
  const { busy, download, downloadAll } = useLabelDownload()

  const materialSpec: LabelSpec = useMemo(
    () => ({
      title: materialName || materialSlug,
      monoRef: materialSlug,
      url: materialLabelUrl(materialSlug),
      caption: t('pooling.labels.caption.material'),
      fileName: materialLabelFileName(materialSlug),
    }),
    [materialName, materialSlug, t]
  )

  const unitSpecs: LabelSpec[] = useMemo(
    () =>
      instances.map((instance, index) => {
        const variant = instanceVariantLabel(instance)
        return {
          title: t('pooling.labels.unit', { index: index + 1 }),
          subtitle: unitLabelSubtitle(materialName, variant),
          monoRef:
            instance.serialNumber || extractIdFromIri(instance.id).slice(0, 8),
          url: instanceLabelUrl(materialSlug, instance.id),
          caption: t('pooling.labels.caption.unit'),
          fileName: unitLabelFileName(materialSlug, {
            serialNumber: instance.serialNumber,
            index,
            variant: variant || undefined,
          }),
        }
      }),
    [instances, materialName, materialSlug, t]
  )

  // Without per-unit labels, a second label still gives the managers a QR to
  // the log book (status, cleaning) — the material label goes to the listing.
  const managedInstance = !showUnits ? instances[0] : undefined
  const managementSpec: LabelSpec | null = useMemo(
    () =>
      managedInstance
        ? {
            title: materialName || materialSlug,
            subtitle: t('pooling.labels.management.subtitle'),
            monoRef: materialSlug,
            url: instanceLabelUrl(materialSlug, managedInstance.id),
            caption: t('pooling.labels.caption.unit'),
            fileName: managementLabelFileName(materialSlug),
          }
        : null,
    [managedInstance, materialName, materialSlug, t]
  )

  return (
    <SimpleGrid
      columns={{ base: 1, md: showUnits || managementSpec ? 2 : 1 }}
      gap={8}
    >
      <VStack align="stretch" gap={4}>
        <Box>
          <Text
            fontSize="xs"
            fontWeight="bold"
            textTransform="uppercase"
            letterSpacing="wider"
            color="fg.muted"
          >
            {t('pooling.labels.dialog.materialColumn')}
          </Text>
          <Text fontSize="sm" color="fg.muted">
            {t('pooling.labels.dialog.materialHint')}
          </Text>
        </Box>
        <LabelPreview spec={materialSpec} maxW="320px" />
        <Box>
          <LabelDownloadSplitButton
            busy={busy}
            onDownload={(format) =>
              download(
                materialSpec,
                format,
                t('pooling.labels.artifact.material')
              )
            }
          />
        </Box>
      </VStack>

      {managementSpec && (
        <ManagementLabelColumn
          spec={managementSpec}
          busy={busy}
          onDownload={(format) =>
            download(
              managementSpec,
              format,
              t('pooling.labels.artifact.management')
            )
          }
        />
      )}

      {showUnits && (
        <VStack align="stretch" gap={3}>
          <HStack justify="space-between" align="flex-start" gap={3}>
            <Box>
              <Text
                fontSize="xs"
                fontWeight="bold"
                textTransform="uppercase"
                letterSpacing="wider"
                color="fg.muted"
              >
                {t('pooling.labels.dialog.unitsColumn', {
                  total: instances.length,
                })}
              </Text>
              <Text fontSize="sm" color="fg.muted">
                {t('pooling.labels.dialog.unitsHint')}
              </Text>
            </Box>
            <LabelDownloadSplitButton
              size="xs"
              busy={busy}
              mainLabelKey="pooling.labels.downloadAll"
              menuLabelKeys={{
                pdf: 'pooling.labels.menu.pdfSheet',
                svg: 'pooling.labels.menu.svgZip',
                png: 'pooling.labels.menu.pngZip',
              }}
              onDownload={(format) =>
                downloadAll(
                  unitSpecs,
                  format,
                  unitsLabelsFileName(materialSlug),
                  t('pooling.labels.artifact.units')
                )
              }
            />
          </HStack>
          <VStack align="stretch" gap={0} maxH="360px" overflowY="auto">
            {unitSpecs.map((spec) => (
              <MaterialUnitLabelRow
                key={spec.url}
                spec={spec}
                busy={busy}
                onDownload={(format) => download(spec, format, spec.title)}
              />
            ))}
          </VStack>
        </VStack>
      )}
    </SimpleGrid>
  )
}
