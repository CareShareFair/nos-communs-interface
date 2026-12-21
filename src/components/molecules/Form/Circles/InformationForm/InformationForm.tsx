import 'react-phone-number-input/style.css'

import {
  Box,
  Flex,
  IconButton,
  Input,
  Textarea,
  VStack,
} from '@chakra-ui/react'
import React from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaInfo } from 'react-icons/fa'

import { CircleInformationFormData } from '@/components/molecules/Form/Circles/CircleForm/types'
import { Checkbox } from '@/components/ui/checkbox'
import { Field } from '@/components/ui/field'
import { Tooltip } from '@/components/ui/tooltip'
import { useCircle } from '@/contexts/Circles/CommunityContext'

import { RequiredAsterisk } from '../../../../atoms/Form/RequiredAsterisk'

export const InformationForm = () => {
  const { t } = useTranslation()
  const {
    setValue,
    watch,
    register,
    formState: { errors },
  } = useFormContext<CircleInformationFormData>()
  const { community } = useCircle()
  const watchedData = watch()

  return (
    <Flex direction={{ base: 'column', md: 'row' }} w="100%">
      <Box w="100%">
        <VStack pl={0} gap={3} alignItems="flex-start">
          <Field
            invalid={errors.name !== undefined}
            label={
              <>
                {t('communities.form.name.label')} <RequiredAsterisk />
              </>
            }
            errorText={errors.name?.message}
          >
            <Input
              type="text"
              required
              {...register('name', {
                value: community?.name,
                required: t('form.required').toString(),
              })}
            />
          </Field>
          <Field
            label={<>{t('communities.form.description.label')} </>}
            invalid={!!errors.description}
            errorText={errors.description?.message}
          >
            <Textarea
              {...register('description', {
                value: community?.description,
              })}
              rows={10}
            />
          </Field>
          <Field
            invalid={!!errors.website}
            errorText={errors.website?.message}
            label={t('communities.form.website.label')}
          >
            <Input
              type="text"
              {...register('website', {
                value: community?.website,
              })}
            />
          </Field>
          <Field
            id="circle-indexable-formcontrol"
            invalid={errors.indexable !== undefined}
            errorText={errors.indexable?.message}
          >
            <Flex gap={5}>
              <Checkbox
                onCheckedChange={(details) =>
                  // Nos Communs : la case dit « invisible », l'API garde `indexable`.
                  setValue('indexable', details.checked !== true)
                }
                checked={watchedData.indexable === false}
              >
                {t('communities.form.hidden.label')}
              </Checkbox>
              <Tooltip
                content={t('communities.form.hidden.help')}
                showArrow={true}
                openDelay={50}
                closeDelay={100}
              >
                <IconButton
                  size="sm"
                  rounded="full"
                  variant="ghost"
                  color="gray.500"
                  aria-label={t('communities.form.hidden.help')}
                >
                  <FaInfo />
                </IconButton>
              </Tooltip>
            </Flex>
          </Field>
        </VStack>
      </Box>
    </Flex>
  )
}
