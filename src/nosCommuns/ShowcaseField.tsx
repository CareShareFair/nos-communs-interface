/*
 * Nos Communs (13 décembre 2026), chantier 5 du lot 1 « qui voit quoi » : case « Mettre en
 * vitrine publique » de l'étape Conditions. Décochée par défaut. Cochée, l'objet publié est
 * visible de tous, même sans compte, dans une version publique (photos, description, prénom
 * du propriétaire, sans adresse ni quartier) ; seuls les membres des communautés avec qui il est
 * partagé peuvent l'emprunter.
 */
import { Box, Flex, Text } from '@chakra-ui/react'
import React from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuGlobe } from 'react-icons/lu'

import type { EditMaterialFormFormValues } from '@/components/molecules/Form/Pooling/Material/types'
import { Checkbox } from '@/components/ui/checkbox'

export const ShowcaseField = () => {
  const { t } = useTranslation()
  const { control } = useFormContext<EditMaterialFormFormValues>()

  return (
    <Box
      borderWidth="1px"
      borderColor="border.muted"
      borderRadius="xl"
      p={4}
      mb={6}
      data-testid="material-showcase-field"
    >
      <Flex gap={3} align="flex-start">
        <Box color="brand.fg" mt={1} flexShrink={0}>
          <LuGlobe size={20} />
        </Box>
        <Box minW={0}>
          <Controller
            name="showcase"
            control={control}
            render={({ field: { value, onChange } }) => (
              <Checkbox
                checked={value === true}
                onCheckedChange={(details) =>
                  onChange(details.checked === true)
                }
              >
                <Text fontWeight="semibold">
                  {t('pooling.form.showcase.label')}
                </Text>
              </Checkbox>
            )}
          />
          <Text fontSize="sm" color="fg.muted" mt={1}>
            {t('pooling.form.showcase.help')}
          </Text>
        </Box>
      </Flex>
    </Box>
  )
}
