import { Badge, Box, Flex, Text } from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { FormProvider } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import {
  FaChevronLeft,
  FaChevronRight,
  FaImages,
  FaInfo,
  FaSave,
} from 'react-icons/fa'
import { LuClipboardCheck, LuSettings } from 'react-icons/lu'
import { TbCircles } from 'react-icons/tb'

import { MaterialSaveImpactDialog } from '@/components/molecules/Form/Pooling/Material/MaterialSaveImpactDialog'
import { PoolingMaterialEditSections } from '@/components/molecules/Form/Pooling/Material/PoolingMaterialEditSections'
import { usePoolingMaterialEditForm } from '@/components/molecules/Form/Pooling/Material/usePoolingMaterialEditForm'
import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  StepsContent,
  StepsItem,
  StepsList,
  StepsRoot,
} from '@/components/ui/steps'
import { Switch } from '@/components/ui/switch'
import { useContextualPath } from '@/hooks/useContextualPath'
import {
  effacerBrouillon,
  garderBrouillon,
  reprendreBrouillon,
} from '@/nosCommuns/brouillonEtapes'
import { useMaterialIsPaused } from '@/nosCommuns/materialStatus'
import { useQuitterSansEnregistrer } from '@/nosCommuns/QuitterSansEnregistrer'
import { usePrixModifies } from '@/nosCommuns/usePrixModifies'
import { useNavigate } from '@/routing'

import { MaterialFormSteps, UpdateMaterialFormProps } from './types'

/*
 * Nos Communs : « affichage simple » du formulaire de modification.
 * Par défaut, seules les étapes utiles à un prêt entre voisins sont montrées ;
 * l'interrupteur « Réglages avancés » fait réapparaître toutes les étapes de
 * Communo. Cacher une étape ne change aucune donnée : l'enregistrement repart
 * des valeurs de l'objet. Le choix est retenu sur l'appareil.
 */
const ADVANCED_STORAGE_KEY = 'nos-communs:formulaire-materiel-avance'

const SIMPLE_STEPS: ReadonlyArray<MaterialFormSteps> = [
  MaterialFormSteps.Informations,
  MaterialFormSteps.Medias,
  MaterialFormSteps.Conditions,
]

type Material = UpdateMaterialFormProps['material']

/** Vrai quand l'objet utilise déjà un réglage que l'affichage simple cache. */
const usesAdvancedSettings = (material: Material): boolean => {
  const customFields: unknown = material.customFields
  const hasCustomFields = Array.isArray(customFields)
    ? customFields.length > 0
    : customFields !== null &&
      typeof customFields === 'object' &&
      Object.keys(customFields).length > 0

  return (
    Boolean(material.instanceManagementEnabled) ||
    (material.variantAxes?.edges?.length ?? 0) > 0 ||
    (material.returnRequirements?.edges?.length ?? 0) > 0 ||
    hasCustomFields
  )
}

export const EditMaterialForm = ({
  material,
  step,
}: UpdateMaterialFormProps) => {
  const { t } = useTranslation()
  // Nos Communs : un objet en pause reste en pause quand on l'enregistre
  const isPaused = useMaterialIsPaused(material.id)
  const saveLabel = isPaused
    ? t('pooling.form.displayMode.saveKeepPaused')
    : t('pooling.form.displayMode.saveAndPublish')
  const navigate = useNavigate()
  const { generateContextualPath } = useContextualPath()

  const {
    methods,
    handleSubmit,
    onSubmit,
    persistInstancesDraftNow,
    register,
    registerMaterialOptionsActivesFlush,
    registerMaterialOptionsDeactivatedOptionIdsGetter,
    saveImpactDialog,
    formState: { isSubmitting, isDirty, dirtyFields },
  } = usePoolingMaterialEditForm(material, {})

  // Nos Communs (lot B) : ne rien perdre en changeant d'étape, et demander avant de quitter
  // la page avec des modifications non enregistrées (champs ou prix).
  useEffect(() => {
    reprendreBrouillon(material.id, methods)
    // Une seule fois par objet : le formulaire est remonté à chaque étape.
  }, [material.id])
  const prixModifies = usePrixModifies(material.id)
  const quitter = useQuitterSansEnregistrer({
    modifie: (isDirty || prixModifies) && !isSubmitting,
    onQuitter: () => effacerBrouillon(material.id),
  })

  // Lu après l'affichage (localStorage n'existe pas côté serveur).
  const [advancedChosen, setAdvancedChosen] = useState(false)
  useEffect(() => {
    try {
      setAdvancedChosen(
        window.localStorage.getItem(ADVANCED_STORAGE_KEY) === '1'
      )
    } catch {
      // Stockage indisponible (navigation privée) : affichage simple.
    }
  }, [])
  // Un lien direct vers une étape avancée l'affiche, sans changer le choix retenu.
  const stepIsAdvancedOnly = !SIMPLE_STEPS.includes(step)
  const showAdvanced = advancedChosen || stepIsAdvancedOnly
  const advancedInUse = usesAdvancedSettings(material)

  const actionBarRef = useRef<HTMLDivElement>(null)
  const [showStickyBar, setShowStickyBar] = useState(false)

  useEffect(() => {
    document.body.classList.add('hide-floating-buttons')
    return () => {
      document.body.classList.remove('hide-floating-buttons')
    }
  }, [])

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyBar(!entry.isIntersecting)
      },
      { threshold: 0.1 }
    )

    if (actionBarRef.current) {
      observer.observe(actionBarRef.current)
    }

    return () => observer.disconnect()
  }, [])

  const allSteps = [
    {
      name: MaterialFormSteps.Informations,
      label: t('pooling.form.informations.title'),
      icon: <FaInfo />,
    },
    {
      name: MaterialFormSteps.Medias,
      label: t('pooling.form.images.title'),
      icon: <FaImages />,
    },
    {
      name: MaterialFormSteps.Options,
      label: t('pooling.form.options.title'),
      icon: <LuSettings />,
    },
    {
      name: MaterialFormSteps.Conditions,
      label: t('pooling.form.conditions.title'),
      icon: <TbCircles />,
    },
    {
      name: MaterialFormSteps.Workflows,
      label: t('pooling.form.workflows.title'),
      icon: <LuClipboardCheck />,
    },
  ]

  const steps = allSteps.filter(
    ({ name }) => showAdvanced || SIMPLE_STEPS.includes(name)
  )

  const currentStep = steps.findIndex(({ name }) => name === step)
  const currentStepIndex = currentStep >= 0 ? currentStep : 0

  const handleStepChange = (stepIndex: number) => {
    if (stepIndex === currentStepIndex) {
      return
    }
    const stepName = steps[stepIndex]?.name
    const changerDEtape = () => {
      persistInstancesDraftNow()
      // Nos Communs (lot B) : les champs modifiés suivent la personne d'une étape à l'autre.
      garderBrouillon(material.id, methods, dirtyFields)
      if (stepName && material.slug) {
        navigate(
          generateContextualPath('materialEditStep', {
            materialSlug: material.slug,
            step: stepName,
          })
        )
      }
    }
    // Les prix ne suivent pas le changement d'étape : on prévient avant de les perdre.
    quitter.demander(changerDEtape, prixModifies, 'etape')
  }

  const handleAdvancedChange = (checked: boolean) => {
    setAdvancedChosen(checked)
    try {
      window.localStorage.setItem(ADVANCED_STORAGE_KEY, checked ? '1' : '0')
    } catch {
      // Stockage indisponible : le choix vaut pour cette page seulement.
    }
    // On quitte une étape qui va disparaître : retour à une étape visible.
    if (!checked && stepIsAdvancedOnly && material.slug) {
      const slug = material.slug
      quitter.demander(
        () => {
          persistInstancesDraftNow()
          garderBrouillon(material.id, methods, dirtyFields)
          navigate(
            generateContextualPath('materialEditStep', {
              materialSlug: slug,
              step: MaterialFormSteps.Conditions,
            })
          )
        },
        prixModifies,
        'etape'
      )
    }
  }

  const goToNextStep = () => {
    if (currentStepIndex < steps.length - 1) {
      handleStepChange(currentStepIndex + 1)
    }
  }

  const goToPreviousStep = () => {
    if (currentStepIndex > 0) {
      handleStepChange(currentStepIndex - 1)
    }
  }

  const stepContentBg = useColorModeValue('white', 'gray.700')

  return (
    <Box
      bg={useColorModeValue('white', 'gray.900')}
      p={{ base: 4, md: 10 }}
      mb={10}
      rounded={{ base: '2xl', md: '3xl' }}
      shadow="full"
      maxW="full"
    >
      <MaterialSaveImpactDialog dialog={saveImpactDialog} />
      {/* Nos Communs (lot B) : demander avant de quitter sans enregistrer. */}
      {quitter.element}

      <StepsRoot
        step={currentStepIndex}
        onStepChange={(e) => handleStepChange(e.step)}
        count={steps.length}
        // Nos Communs : pastilles plus petites sur téléphone (5 étapes en mode avancé
        // dépassaient de la carte sous Firefox mobile).
        size={{ base: 'sm', md: 'md' }}
      >
        <Flex
          justify="flex-end"
          align="center"
          gap={3}
          mb={4}
          wrap="wrap"
          data-testid="material-form-display-mode"
        >
          {advancedInUse && !showAdvanced && (
            <Badge colorPalette="orange" variant="subtle">
              {t('pooling.form.displayMode.advancedActive')}
            </Badge>
          )}
          <Switch
            size="sm"
            checked={showAdvanced}
            onCheckedChange={(e) => handleAdvancedChange(e.checked)}
          >
            <Text as="span" fontSize="sm">
              {t('pooling.form.displayMode.advancedToggle')}
            </Text>
          </Switch>
        </Flex>
        {!showAdvanced && (
          <Text fontSize="xs" color="fg.muted" textAlign="end" mt={-3} mb={4}>
            {t('pooling.form.displayMode.advancedHint')}
          </Text>
        )}

        <Text hideFrom="md" fontSize="sm" fontWeight="semibold" mb={3}>
          {t('pooling.form.displayMode.stepOf', {
            current: currentStepIndex + 1,
            total: steps.length,
            label: steps[currentStepIndex]?.label,
          })}
        </Text>
        <StepsList
          // Nos Communs : traits entre les pastilles plus courts sur téléphone.
          css={{ '--steps-gutter': '4px', md: { '--steps-gutter': '12px' } }}
        >
          {steps.map((_step, index) => (
            <StepsItem
              key={`step-item-${_step.name}`}
              gap={{ base: 1, md: 3 }}
              index={index}
              title={_step.label}
              icon={_step.icon}
              titleHideBelow="md"
            />
          ))}
        </StepsList>

        <FormProvider {...methods}>
          <form onSubmit={handleSubmit(onSubmit)}>
            <input
              type="hidden"
              {...register('id', {
                value: material.id,
              })}
            />
            {steps.map((_step, index) => (
              <StepsContent index={index} key={`step-content-${_step.name}`}>
                <Box
                  p={{ base: 2, md: 8 }}
                  bg={stepContentBg}
                  my={{ base: 4, md: 8 }}
                  rounded="2xl"
                >
                  <PoolingMaterialEditSections
                    layout="wizard"
                    material={material}
                    step={_step.name}
                    registerMaterialOptionsActivesFlush={
                      registerMaterialOptionsActivesFlush
                    }
                    registerMaterialOptionsDeactivatedOptionIdsGetter={
                      registerMaterialOptionsDeactivatedOptionIdsGetter
                    }
                    isSubmitting={isSubmitting}
                    showCustomFields={showAdvanced}
                  />
                </Box>
              </StepsContent>
            ))}

            <Flex
              ref={actionBarRef}
              justifyContent="space-between"
              wrap="wrap"
              gap={2}
              py={4}
              mb={4}
            >
              <Flex gap={2}>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={goToPreviousStep}
                  disabled={currentStepIndex === 0}
                >
                  <FaChevronLeft />
                  {t('global:previous')}
                </Button>
                {currentStepIndex < steps.length - 1 && (
                  <Button variant="outline" size="sm" onClick={goToNextStep}>
                    {t('global:next')}
                    <FaChevronRight />
                  </Button>
                )}
              </Flex>
              <Button
                type="submit"
                variant="solid"
                size="sm"
                colorPalette="brand"
                loading={isSubmitting}
              >
                <FaSave />
                {/* Nos Communs : l'API publie l'objet à l'enregistrement, sauf s'il est en pause. */}
                {saveLabel}
              </Button>
            </Flex>

            {showStickyBar && (
              <Flex
                justifyContent="space-between"
                wrap="wrap"
                gap={2}
                position="sticky"
                // Nos Communs : sur téléphone, la barre collante se pose au-dessus de la barre de
                // navigation du bas (92 px) au lieu de passer dessous.
                bottom={{
                  base: 'calc(96px + env(safe-area-inset-bottom))',
                  md: 0,
                }}
                bg="white"
                _dark={{ bg: 'gray.800', borderColor: 'gray.700' }}
                py={4}
                px={{ base: 4, md: 6 }}
                mx={{ base: -4, md: -6 }}
                borderTop="1px solid"
                borderColor="gray.200"
                zIndex={100}
                boxShadow="0 -4px 12px rgba(0, 0, 0, 0.1)"
                borderRadius="xl"
              >
                <Flex gap={2}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={goToPreviousStep}
                    disabled={currentStepIndex === 0}
                  >
                    <FaChevronLeft />
                    {t('global:previous')}
                  </Button>
                  {currentStepIndex < steps.length - 1 && (
                    <Button variant="outline" size="sm" onClick={goToNextStep}>
                      {t('global:next')}
                      <FaChevronRight />
                    </Button>
                  )}
                </Flex>
                <Button
                  type="submit"
                  variant="solid"
                  size="sm"
                  colorPalette="brand"
                  loading={isSubmitting}
                >
                  <FaSave />
                  {saveLabel}
                </Button>
              </Flex>
            )}
          </form>
        </FormProvider>
      </StepsRoot>
    </Box>
  )
}
