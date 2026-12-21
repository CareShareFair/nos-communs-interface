import {
  Badge,
  Box,
  Flex,
  HStack,
  Input,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react'
import React from 'react'
import { Controller, FormProvider } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaSave, FaTrash } from 'react-icons/fa'
import { LuTriangleAlert } from 'react-icons/lu'

import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Switch } from '@/components/ui/switch'

import { parseEmailDomains } from './networkSsoFormUtils'
import { useNetworkProConnectFormBlock } from './useNetworkProConnectFormBlock'

const ZERO_PROGRESS = { completed: 0, total: 0, percentage: 0 }

/**
 * ProConnect activation form for a network.
 *
 * Deliberately credential-free: Communo registers once as a ProConnect service provider, so a
 * collectivité administrator only decides whether ProConnect is on and which of their email
 * domains it covers. Those domains are the authorization boundary — an agent whose domain is
 * not listed here is refused, even though ProConnect authenticated them successfully.
 */
export const NetworkProConnectFormBlock = () => {
  const { t } = useTranslation()
  const {
    methods,
    onSubmit,
    onDelete,
    loading,
    saving,
    deleting,
    hasProvider,
    deleteDialogOpen,
    setDeleteDialogOpen,
  } = useNetworkProConnectFormBlock()

  const {
    handleSubmit,
    register,
    control,
    watch,
    formState: { errors },
  } = methods

  const parsedDomains = parseEmailDomains(watch('emailDomains') ?? '')

  if (loading) {
    return null
  }

  return (
    <FormProvider {...methods}>
      <Box asChild w="full">
        <form onSubmit={handleSubmit(onSubmit)}>
          <VStack gap={5} alignItems="stretch">
            <Text color="fg.muted" textStyle="sm">
              {t('networks.edit.sso.proConnect.description')}
            </Text>

            <Field>
              <Controller
                name="enabled"
                control={control}
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onCheckedChange={(details: { checked: boolean }) =>
                      field.onChange(details.checked)
                    }
                  >
                    {t('networks.edit.sso.proConnect.fields.enabled.label')}
                  </Switch>
                )}
              />
            </Field>

            <Field
              label={t('networks.edit.sso.fields.emailDomains.label')}
              helperText={t(
                'networks.edit.sso.proConnect.fields.emailDomains.helperText'
              )}
              errorText={errors.emailDomains?.message}
            >
              <Input
                placeholder={t(
                  'networks.edit.sso.fields.emailDomains.placeholder'
                )}
                {...register('emailDomains')}
              />
              {parsedDomains.length > 0 && (
                <Flex gap={2} wrap="wrap" mt={2}>
                  {parsedDomains.map((domain) => (
                    <Badge key={domain} colorPalette="brand" variant="subtle">
                      {domain}
                    </Badge>
                  ))}
                </Flex>
              )}
            </Field>

            {hasProvider && (
              <Flex
                direction={{ base: 'column', md: 'row' }}
                justify="space-between"
                align={{ base: 'stretch', md: 'center' }}
                gap={4}
                borderWidth="1px"
                borderStyle="dashed"
                borderColor="red.emphasized"
                borderRadius="2xl"
                bg="red.subtle"
                p={{ base: 4, md: 5 }}
              >
                <Box>
                  <HStack gap={2} color="red.fg" fontWeight="semibold">
                    <LuTriangleAlert size={17} />
                    <Text>
                      {t('networks.edit.sso.proConnect.dangerZone.title')}
                    </Text>
                  </HStack>
                  <Text color="fg.muted" textStyle="sm" mt={1}>
                    {t('networks.edit.sso.proConnect.dangerZone.description')}
                  </Text>
                </Box>
                <Button
                  type="button"
                  variant="outline"
                  colorPalette="red"
                  flexShrink={0}
                  onClick={() => setDeleteDialogOpen(true)}
                >
                  <FaTrash />
                  {t('networks.edit.sso.delete.button')}
                </Button>
              </Flex>
            )}

            <HStack justify="flex-end">
              <Button
                type="submit"
                colorPalette="brand"
                loading={saving}
                disabled={saving}
              >
                <FaSave />
                {t('global:save')}
              </Button>
            </HStack>
          </VStack>
        </form>
      </Box>

      <ConfirmDialog
        title={t('networks.edit.sso.proConnect.delete.confirmTitle')}
        description={t('networks.edit.sso.proConnect.delete.confirmBody')}
        confirmLabelKey="networks.edit.sso.delete.confirm"
        confirmColorPalette="red"
        open={deleteDialogOpen}
        setOpen={setDeleteDialogOpen}
        onConfirm={onDelete}
        isActive={deleting}
        progress={ZERO_PROGRESS}
      />
    </FormProvider>
  )
}
