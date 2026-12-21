/*
 * Nos Communs (13 décembre 2026), chantier 6 du lot 1 : choix « Partage » (par défaut),
 * « Don » ou « Vente » à l'étape Conditions, et prix indicatif d'une vente. Passer en don ou
 * en vente coche la vitrine publique (décochable) : ces annonces cherchent un public large.
 * Un voisin intéressé envoie une demande (« Je suis intéressé·e »), sans prix ni retour.
 */
import { Box, Flex, Input, Text } from '@chakra-ui/react'
import React, { useState } from 'react'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuGift } from 'react-icons/lu'

import type { EditMaterialFormFormValues } from '@/components/molecules/Form/Pooling/Material/types'
import { SegmentedControl } from '@/components/ui/segmented-control'

import { asListingType, LISTING_TYPES } from './listingType'

const centsToInput = (cents: number | null | undefined): string =>
  typeof cents === 'number' ? (cents / 100).toString().replace('.', ',') : ''

const inputToCents = (value: string): number | null => {
  const normalized = value.replace(/\s/g, '').replace(',', '.')
  if (normalized === '') return null
  const euros = Number(normalized)
  return Number.isFinite(euros) && euros >= 0 ? Math.round(euros * 100) : null
}

export const ListingTypeField = () => {
  const { t } = useTranslation()
  const { control, setValue } = useFormContext<EditMaterialFormFormValues>()
  const listingType = asListingType(useWatch({ control, name: 'listingType' }))

  return (
    <Box
      borderWidth="1px"
      borderColor="border.muted"
      borderRadius="xl"
      p={4}
      mb={6}
      data-testid="material-listing-type-field"
    >
      <Flex gap={3} align="flex-start">
        <Box color="brand.fg" mt={1} flexShrink={0}>
          <LuGift size={20} />
        </Box>
        <Box minW={0} flex={1}>
          <Text fontWeight="semibold" mb={2}>
            {t('pooling.form.listingType.label')}
          </Text>
          <Controller
            name="listingType"
            control={control}
            render={({ field: { value, onChange } }) => (
              <SegmentedControl
                value={asListingType(value)}
                onValueChange={(details) => {
                  const previous = asListingType(value)
                  const next = asListingType(details.value)
                  onChange(next)
                  // Un don ou une vente cherche un public large : vitrine cochée en quittant
                  // « Partage » (décochable, et pas recochée entre Don et Vente).
                  if (previous === 'share' && next !== 'share') {
                    setValue('showcase', true, { shouldDirty: true })
                  }
                  if (next !== 'sale') {
                    setValue('indicativePriceInCents', null, {
                      shouldDirty: true,
                    })
                  }
                }}
                items={LISTING_TYPES.map((type) => ({
                  value: type,
                  label: t(`pooling.listingType.${type}`),
                }))}
              />
            )}
          />
          <Text fontSize="sm" color="fg.muted" mt={2}>
            {t(`pooling.form.listingType.help.${listingType}`)}
          </Text>
          {listingType === 'sale' && <IndicativePriceInput />}
        </Box>
      </Flex>
    </Box>
  )
}

const IndicativePriceInput = () => {
  const { t } = useTranslation()
  const { control } = useFormContext<EditMaterialFormFormValues>()

  return (
    <Controller
      name="indicativePriceInCents"
      control={control}
      render={({ field: { value, onChange } }) => (
        <PriceInput
          value={value ?? null}
          onChange={onChange}
          label={t('pooling.form.listingType.price')}
          invalidLabel={t('pooling.form.listingType.priceInvalid')}
        />
      )}
    />
  )
}

/** Saisie libre (« 12 », « 12,50 ») ; le montant en centimes suit à chaque frappe valide. */
const PriceInput = ({
  value,
  onChange,
  label,
  invalidLabel,
}: {
  value: number | null
  onChange: (cents: number | null) => void
  label: string
  invalidLabel: string
}) => {
  const [text, setText] = useState(() => centsToInput(value))

  return (
    <Box mt={3} maxW="12rem">
      <Text asChild fontSize="sm" fontWeight="medium">
        <label htmlFor="indicative-price">{label}</label>
      </Text>
      <Flex align="center" gap={2} mt={1}>
        <Input
          id="indicative-price"
          inputMode="decimal"
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            onChange(inputToCents(event.target.value))
          }}
        />
        <Text>€</Text>
      </Flex>
      {text.trim() !== '' && inputToCents(text) === null && (
        <Text fontSize="xs" color="fg.error" mt={1}>
          {invalidLabel}
        </Text>
      )}
    </Box>
  )
}
