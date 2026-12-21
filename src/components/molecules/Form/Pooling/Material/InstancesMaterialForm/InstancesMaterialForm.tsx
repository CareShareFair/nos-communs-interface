import { Box, Flex, Text, VStack } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuBoxes, LuClipboardList } from 'react-icons/lu'

import { RadioCardItem, RadioCardRoot } from '@/components/ui/radio-card'
import { Switch } from '@/components/ui/switch'

import { bookableUnitCount } from '../materialFormDrafts'
import { EditMaterialFormFormValues } from '../types'
import { InstancesMaterialFormProps } from '../types'
import { StockModeSection } from './StockModeSection'
import { EditInstanceDialog } from './units/EditInstanceDialog'
import { useUnitsDraft } from './units/useUnitsDraft'
import { UnitsModeSection } from './UnitsModeSection'
import { VariantAxesEditor } from './variants/VariantAxesEditor'
import type { ImageNode } from './variants/variantImagesUtils'
import { VariantsToggle } from './variants/VariantsToggle'

export const InstancesMaterialForm = ({
  material,
}: InstancesMaterialFormProps) => {
  const { t } = useTranslation()
  const { watch, setValue } = useFormContext<EditMaterialFormFormValues>()

  const isInstanceManagementEnabled = !!watch('instanceManagementEnabled')
  const stockOnlyMode = !!watch('stockOnlyMode')
  const variantAxes = watch('variantAxes') ?? []
  const images: ImageNode[] = useMemo(
    () =>
      (material?.images?.edges ?? [])
        .map((edge) => edge?.node)
        .filter((node): node is NonNullable<typeof node> => !!node),
    [material?.images?.edges]
  )

  const units = useUnitsDraft(material)

  return (
    <Box maxW="6xl">
      <VStack align="stretch" gap={6}>
        {/* Instance management toggle */}
        <Box>
          <Switch
            checked={isInstanceManagementEnabled}
            onCheckedChange={(details) => {
              setValue('instanceManagementEnabled', !!details.checked, {
                shouldDirty: true,
              })
            }}
            colorPalette="brand"
            size="sm"
          >
            {t('pooling.form.options.instances.enableLabel')}
          </Switch>
          <Text mt={1} fontSize="xs" color="fg.muted" ml="36px">
            {t('pooling.form.options.instances.enableDescription')}
          </Text>
        </Box>

        {/* Mode choice: Stock simple vs Gestion par unités (only when multi-instance is on) */}
        {isInstanceManagementEnabled && (
          <>
            <RadioCardRoot
              size="lg"
              value={stockOnlyMode ? 'stock' : 'units'}
              onValueChange={(e) => {
                const v = e.value === 'stock'
                setValue('stockOnlyMode', v, { shouldDirty: true })
                if (v) {
                  const count = material ? bookableUnitCount(material) : 0
                  setValue('stockQuantity', count || 1, { shouldDirty: true })
                }
              }}
              width="100%"
            >
              <Flex
                gap="4"
                wrap="nowrap"
                direction="row"
                align="stretch"
                width="100%"
              >
                <RadioCardItem
                  value="stock"
                  flex="1"
                  minW={0}
                  icon={<LuBoxes size={28} />}
                  label={t('pooling.form.options.modeStock.title')}
                  description={t('pooling.form.options.modeStock.description')}
                />
                <RadioCardItem
                  value="units"
                  flex="1"
                  minW={0}
                  icon={<LuClipboardList size={28} />}
                  label={t('pooling.form.options.modeUnits.title')}
                  description={t('pooling.form.options.modeUnits.description')}
                />
              </Flex>
            </RadioCardRoot>

            <VariantsToggle />
            {variantAxes.length > 0 && <VariantAxesEditor />}

            {stockOnlyMode ? (
              <StockModeSection images={images} />
            ) : (
              <UnitsModeSection units={units} />
            )}
          </>
        )}
      </VStack>

      {/* Edit dialog */}
      {units.editingIndex !== null && (
        <EditInstanceDialog
          open
          onClose={() => units.setEditingIndex(null)}
          index={units.editingIndex}
        />
      )}
    </Box>
  )
}
