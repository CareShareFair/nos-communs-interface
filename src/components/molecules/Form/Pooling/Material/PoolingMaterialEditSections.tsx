import { Box, Grid, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FaImages } from 'react-icons/fa'
import { LuBoxes, LuFileText, LuListPlus, LuPackagePlus } from 'react-icons/lu'

import { H2 } from '@/components/atoms/Heading'
import { ConditionsMaterialForm } from '@/components/molecules/Form/Pooling/Material/ConditionsMaterialForm/ConditionsMaterialForm'
import { CustomFieldsMaterialForm } from '@/components/molecules/Form/Pooling/Material/CustomFieldsMaterialForm/CustomFieldsMaterialForm'
import { AttachmentMaterialForm } from '@/components/molecules/Form/Pooling/Material/ImageMaterialForm/AttachmentMaterialForm'
import { ImageMaterialForm } from '@/components/molecules/Form/Pooling/Material/ImageMaterialForm/ImageMaterialForm'
import { InformationMaterialForm } from '@/components/molecules/Form/Pooling/Material/InformationMaterialForm/InformationMaterialForm'
import { InstancesMaterialForm } from '@/components/molecules/Form/Pooling/Material/InstancesMaterialForm/InstancesMaterialForm'
import { MaterialOptionsMaterialForm } from '@/components/molecules/Form/Pooling/Material/MaterialOptionsMaterialForm'
import {
  MaterialFormSteps,
  UpdateMaterialFormProps,
} from '@/components/molecules/Form/Pooling/Material/types'
import { WorkflowsMaterialForm } from '@/components/molecules/Form/Pooling/Material/WorkflowsMaterialForm/WorkflowsMaterialForm'

type Material = NonNullable<UpdateMaterialFormProps['material']>

type PoolingMaterialEditSectionsShared = {
  material: Material
  registerMaterialOptionsActivesFlush?: (fn: () => Promise<void>) => () => void
  registerMaterialOptionsDeactivatedOptionIdsGetter?: (
    fn: () => string[]
  ) => () => void
  isSubmitting?: boolean
  /**
   * Nos Communs : section « Champs personnalisés » de l'étape Informations.
   * Cachée en affichage simple du formulaire (vrai par défaut).
   */
  showCustomFields?: boolean
}

export type PoolingMaterialEditSectionsProps =
  | (PoolingMaterialEditSectionsShared & { layout: 'single-page' })
  | (PoolingMaterialEditSectionsShared & {
      layout: 'wizard'
      step: MaterialFormSteps
    })

function SectionColumn({
  icon,
  color,
  title,
  description,
  children,
}: {
  icon: React.ReactNode
  color: string
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <Box>
      <Box mb={4} display="flex" gap={3}>
        <Box color={color} mt={1} flexShrink={0}>
          {icon}
        </Box>
        <Box>
          <Text fontWeight="semibold" fontSize="lg">
            {title}
          </Text>
          <Text fontSize="sm" color="fg.muted">
            {description}
          </Text>
        </Box>
      </Box>
      <Box
        bg="white"
        _dark={{ bg: 'gray.800', borderColor: 'gray.700' }}
        borderWidth="1px"
        borderColor="gray.200"
        borderRadius="2xl"
        p={5}
      >
        {children}
      </Box>
    </Box>
  )
}

function MediasSection({ material }: { material: Material }) {
  const { t } = useTranslation()
  return (
    <Box>
      <Box mb={8}>
        <H2 fontSize="3xl">{t('pooling.form.medias.pageTitle')}</H2>
        <Text color="fg.muted">{t('pooling.form.medias.pageDescription')}</Text>
      </Box>

      <Grid templateColumns={{ base: '1fr', lg: '2fr 1fr' }} gap={8}>
        <SectionColumn
          icon={<FaImages size={20} />}
          color="brand.fg"
          title={t('pooling.form.images.sectionTitle')}
          description={t('pooling.form.images.sectionDescription')}
        >
          <ImageMaterialForm material={material} />
        </SectionColumn>

        <SectionColumn
          icon={<LuFileText size={20} />}
          color="brand.fg"
          title={t('pooling.form.attachments.sectionTitle')}
          description={t('pooling.form.attachments.sectionDescription')}
        >
          <AttachmentMaterialForm material={material} />
        </SectionColumn>
      </Grid>
    </Box>
  )
}

function OptionsSection({
  material,
  registerMaterialOptionsActivesFlush,
  registerMaterialOptionsDeactivatedOptionIdsGetter,
  isSubmitting,
}: {
  material: Material
  registerMaterialOptionsActivesFlush?: (fn: () => Promise<void>) => () => void
  registerMaterialOptionsDeactivatedOptionIdsGetter?: (
    fn: () => string[]
  ) => () => void
  isSubmitting?: boolean
}) {
  const { t } = useTranslation()
  return (
    <Box>
      <Box mb={8}>
        <H2 fontSize="3xl">{t('pooling.form.options.pageTitle')}</H2>
        <Text color="fg.muted">
          {t('pooling.form.options.pageDescription')}
        </Text>
      </Box>

      <Grid templateColumns={{ base: '1fr', lg: '1fr 1fr' }} gap={8}>
        <SectionColumn
          icon={<LuBoxes size={20} />}
          color="green.500"
          title={t('pooling.form.options.stockSectionTitle')}
          description={t('pooling.form.options.stockSectionDescription')}
        >
          <InstancesMaterialForm material={material} />
        </SectionColumn>

        <SectionColumn
          icon={<LuPackagePlus size={20} />}
          color="brand.fg"
          title={t('pooling.form.addons.title')}
          description={t('pooling.form.addons.description')}
        >
          <MaterialOptionsMaterialForm
            materialId={material.id}
            materialSlug={material.slug}
            registerMaterialOptionsActivesFlush={
              registerMaterialOptionsActivesFlush
            }
            registerMaterialOptionsDeactivatedOptionIdsGetter={
              registerMaterialOptionsDeactivatedOptionIdsGetter
            }
            isSubmitting={isSubmitting}
          />
        </SectionColumn>
      </Grid>
    </Box>
  )
}

/**
 * Shared body of the material edit flow (pooling + admin): one source of truth
 * for which sub-forms are shown. Wizard layout shows a single step; admin uses
 * single-page (all sections, no stepper).
 */
export function PoolingMaterialEditSections(
  props: PoolingMaterialEditSectionsProps
) {
  const {
    material,
    registerMaterialOptionsActivesFlush,
    registerMaterialOptionsDeactivatedOptionIdsGetter,
    isSubmitting,
    showCustomFields = true,
  } = props
  const { t } = useTranslation()

  const information = (
    // Wide enough for the two-column layout (fields + category picker) on desktop
    <Stack maxW="8xl" gap={10}>
      <InformationMaterialForm material={material} />
      {showCustomFields && (
        <Box maxW="4xl">
          <SectionColumn
            icon={<LuListPlus size={20} />}
            color="brand.fg"
            title={t('pooling.form.customFields.sectionTitle')}
            description={t('pooling.form.customFields.sectionDescription')}
          >
            <CustomFieldsMaterialForm materialId={material.id} />
          </SectionColumn>
        </Box>
      )}
    </Stack>
  )

  const medias = <MediasSection material={material} />

  const options = (
    <OptionsSection
      material={material}
      registerMaterialOptionsActivesFlush={registerMaterialOptionsActivesFlush}
      registerMaterialOptionsDeactivatedOptionIdsGetter={
        registerMaterialOptionsDeactivatedOptionIdsGetter
      }
      isSubmitting={isSubmitting}
    />
  )

  const conditions = <ConditionsMaterialForm material={material} />

  const workflows = <WorkflowsMaterialForm material={material} />

  if (props.layout === 'single-page') {
    return (
      <Stack gap={10} align="stretch" w="full">
        {information}
        {medias}
        {options}
        {conditions}
        {workflows}
      </Stack>
    )
  }

  switch (props.step) {
    case MaterialFormSteps.Informations:
      return information
    case MaterialFormSteps.Medias:
      return medias
    case MaterialFormSteps.Options:
      return options
    case MaterialFormSteps.Conditions:
      return conditions
    case MaterialFormSteps.Workflows:
      return workflows
    default:
      return information
  }
}
