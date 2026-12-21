import { Accordion, Box, Stack } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuBadgeEuro,
  LuCalendarDays,
  LuLayers,
  LuListChecks,
} from 'react-icons/lu'

import { GroupAccordionItem } from '@/components/molecules/accordions'
import { PriceGrid } from '@/components/molecules/Booking/PriceGrid'
import { parseCustomFields } from '@/components/molecules/Form/Pooling/Material/CustomFieldsMaterialForm/customFieldsUtils'
import { MaterialCharacteristics } from '@/components/views/pooling/show/MaterialCharacteristics'
import { toVariantAxes } from '@/components/views/pooling/show/variants/materialVariantsUtils'

import { PreviewAvailability } from './PreviewAvailability'
import { PreviewPriceBox } from './PreviewPriceBox'
import { PreviewQuantity } from './PreviewQuantity'
import { parsePricingPeriods, type PreviewMaterial } from './previewUtils'

type Props = {
  material: PreviewMaterial
  forCircleName: string | null
  priceLabel: string | null
  stock: number
  /** The quantity searched for, within the stock: the calendar tells whether it is free. */
  quantity: number
  /** Dates of the search, marked on the calendar. */
  dates?: { from: string | null; to: string | null }
}

/** Only the availability is open at first: the panel then fits the window without scrolling. */
const DEFAULT_OPEN = ['availability']

/**
 * The details of the preview as the groups of the material form's "Conditions" step
 * (`GroupAccordionItem`): availability, pricing, quantity (from two units, for information) and
 * characteristics.
 * Collapsed, each group tells its gist on its header.
 */
export const PreviewAccordion = ({
  material,
  forCircleName,
  priceLabel,
  stock,
  quantity,
  dates,
}: Props) => {
  const { t } = useTranslation()
  const periods = useMemo(
    () => parsePricingPeriods(material.userPricingPeriods),
    [material.userPricingPeriods]
  )
  // Variants are carried by the units, as on the material page (`useMaterialVariantSelection`).
  const axes = useMemo(
    () =>
      material.instanceManagementEnabled
        ? toVariantAxes(
            material.variantAxes,
            Array.isArray(material.bookableVariantValueIds)
              ? (material.bookableVariantValueIds as string[])
              : null
          )
        : [],
    [
      material.instanceManagementEnabled,
      material.variantAxes,
      material.bookableVariantValueIds,
    ]
  )
  // The rows `MaterialCharacteristics` shows, named on the collapsed header.
  const characteristics = useMemo(
    () => [
      ...axes.map((axis) => axis.name),
      ...(material.reference
        ? [t('pooling.show.characteristics.reference')]
        : []),
      ...parseCustomFields(material.customFields)
        .filter((field) => field.value !== '')
        .map((field) => field.label),
    ],
    [axes, material.reference, material.customFields, t]
  )
  const pricingSummary = [
    forCircleName
      ? t('pooling.search.v2.preview.price.forCircle', { name: forCircleName })
      : t('pooling.search.v2.preview.price.forMe'),
    priceLabel ?? t('pooling.search.v2.preview.price.onRequest'),
  ].join(' · ')

  return (
    <Accordion.Root
      multiple
      defaultValue={DEFAULT_OPEN}
      variant="plain"
      // A notch denser than the material form: the panel has to fit the window. Two notches
      // on a phone's bottom sheet: the group headers and their icon tighten too.
      css={{
        '& [data-part="item-content"] > div': {
          paddingBlock: { base: '2', md: '3' },
          paddingInline: { base: '3', md: '4' },
        },
        '& [data-part="item-trigger"]': {
          paddingBlock: { base: '2', md: '3' },
          paddingInline: { base: '3', md: '4' },
        },
        '& [data-part="item-trigger"] > div > div:first-of-type': {
          padding: { base: '1.5', md: '2' },
        },
      }}
    >
      <GroupAccordionItem
        value="availability"
        icon={<LuCalendarDays size={18} />}
        colorScheme="blue"
        title={t('pooling.search.v2.preview.availability.title')}
        mb={1.5}
      >
        <PreviewAvailability
          material={material}
          stock={stock}
          quantity={quantity}
          from={dates?.from}
          to={dates?.to}
        />
      </GroupAccordionItem>
      <GroupAccordionItem
        value="pricing"
        icon={<LuBadgeEuro size={18} />}
        colorScheme="yellow"
        title={t('pooling.search.v2.preview.price.title')}
        summary={pricingSummary}
        mb={1.5}
      >
        <Stack gap={3}>
          <PreviewPriceBox
            forCircleName={forCircleName}
            priceLabel={priceLabel}
          />
          {periods.some((period) => period.enabled) && (
            <PriceGrid availablePeriods={periods} showOnlyEnabled compact />
          )}
        </Stack>
      </GroupAccordionItem>
      {stock > 1 && (
        <GroupAccordionItem
          value="quantity"
          icon={<LuLayers size={18} />}
          colorScheme="green"
          title={t('pooling.search.v2.preview.quantity.title')}
          summary={t(
            axes.length > 0
              ? 'pooling.search.v2.preview.quantity.summaryVariants'
              : 'pooling.search.v2.preview.quantity.summary',
            { count: stock }
          )}
          mb={1.5}
        >
          <PreviewQuantity materialId={material.id} stock={stock} axes={axes} />
        </GroupAccordionItem>
      )}
      {characteristics.length > 0 && (
        <GroupAccordionItem
          value="characteristics"
          icon={<LuListChecks size={18} />}
          colorScheme="teal"
          title={t('pooling.show.characteristics.title')}
          summary={[
            ...characteristics.slice(0, 3),
            ...(characteristics.length > 3
              ? [`+${characteristics.length - 3}`]
              : []),
          ].join(' · ')}
          mb={0}
        >
          {/* The page's table, its own heading replaced by the group's. */}
          <Box
            css={{
              '& > div': { marginTop: 0 },
              '& h2': { display: 'none' },
            }}
          >
            <MaterialCharacteristics
              reference={material.reference}
              customFields={material.customFields}
              axes={axes}
            />
          </Box>
        </GroupAccordionItem>
      )}
    </Accordion.Root>
  )
}
