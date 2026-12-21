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
import { ClipboardButton, ClipboardRoot } from '@/components/ui/clipboard'
import { Field } from '@/components/ui/field'
import { PasswordInput } from '@/components/ui/password-input'
import { Switch } from '@/components/ui/switch'
import { NetworkSsoEmptyState } from '@/components/views/networks/my/settings/NetworkSsoEmptyState'

import { parseEmailDomains } from './networkSsoFormUtils'
import { useNetworkSsoFormBlock } from './useNetworkSsoFormBlock'

const ZERO_PROGRESS = { completed: 0, total: 0, percentage: 0 }

/** Boxed group of related fields, mirroring the SSO configuration sections. */
const SsoGroup = ({
  legend,
  hint,
  children,
}: {
  legend: string
  hint?: string
  children: React.ReactNode
}) => (
  <Box
    borderWidth="1px"
    borderRadius="2xl"
    bg="bg.subtle"
    p={{ base: 4, md: 6 }}
  >
    <Text
      textStyle="xs"
      fontWeight="bold"
      letterSpacing="0.06em"
      textTransform="uppercase"
      color="fg.muted"
    >
      {legend}
    </Text>
    {hint && (
      <Text color="fg.muted" textStyle="sm" mt={1}>
        {hint}
      </Text>
    )}
    <Stack gap={4} mt={4}>
      {children}
    </Stack>
  </Box>
)

export const NetworkSsoFormBlock = () => {
  const { t } = useTranslation()
  const {
    methods,
    onSubmit,
    onDelete,
    loading,
    saving,
    deleting,
    hasIdp,
    loginUrl,
    deleteDialogOpen,
    setDeleteDialogOpen,
  } = useNetworkSsoFormBlock()

  const [configuring, setConfiguring] = React.useState(false)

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

  if (!hasIdp && !configuring) {
    return <NetworkSsoEmptyState onConfigure={() => setConfiguring(true)} />
  }

  return (
    <FormProvider {...methods}>
      <Box asChild w="full">
        <form onSubmit={handleSubmit(onSubmit)}>
          <VStack gap={5} alignItems="stretch">
            <SsoGroup legend={t('networks.edit.sso.groups.identity')}>
              <Field
                label={t('networks.edit.sso.fields.displayName.label')}
                required
              >
                <Input {...register('displayName', { required: true })} />
              </Field>
            </SsoGroup>

            <SsoGroup legend={t('networks.edit.sso.groups.oidc')}>
              <Field
                label={t('networks.edit.sso.fields.oidcDiscoveryUrl.label')}
                helperText={t(
                  'networks.edit.sso.fields.oidcDiscoveryUrl.helperText'
                )}
                errorText={errors.oidcDiscoveryUrl?.message}
                required
              >
                <Input
                  placeholder={t(
                    'networks.edit.sso.fields.oidcDiscoveryUrl.placeholder'
                  )}
                  {...register('oidcDiscoveryUrl', { required: true })}
                />
              </Field>

              <Flex gap={4} direction={{ base: 'column', md: 'row' }}>
                <Field
                  label={t('networks.edit.sso.fields.clientId.label')}
                  required
                >
                  <Input {...register('clientId', { required: true })} />
                </Field>
                <Field
                  label={t('networks.edit.sso.fields.clientSecret.label')}
                  helperText={t(
                    'networks.edit.sso.fields.clientSecret.helperText'
                  )}
                  errorText={errors.clientSecret?.message}
                  required={!hasIdp}
                >
                  <PasswordInput
                    autoComplete="new-password"
                    placeholder={
                      hasIdp
                        ? t('networks.edit.sso.fields.clientSecret.unchanged')
                        : undefined
                    }
                    {...register('clientSecret')}
                  />
                </Field>
              </Flex>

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
                      {t('networks.edit.sso.fields.enabled.label')}
                    </Switch>
                  )}
                />
              </Field>
            </SsoGroup>

            <SsoGroup
              legend={t('networks.edit.sso.groups.emailAccess')}
              hint={t('networks.edit.sso.groups.emailAccessHelp')}
            >
              <Field
                label={t('networks.edit.sso.fields.emailDomains.label')}
                helperText={t(
                  'networks.edit.sso.fields.emailDomains.helperText'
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
            </SsoGroup>

            <Box
              borderWidth="1px"
              borderColor="brand.emphasized"
              bg="brand.subtle"
              borderRadius="2xl"
              p={{ base: 4, md: 6 }}
            >
              <Stack gap={4}>
                <Field
                  label={t('networks.edit.sso.loginUrl.label')}
                  helperText={t('networks.edit.sso.loginUrl.help')}
                >
                  <ClipboardRoot value={loginUrl} cursor="copy" w="full">
                    <HStack w="full">
                      <Text
                        fontSize="sm"
                        color="fg.muted"
                        wordBreak="break-all"
                        flex="1"
                      >
                        {loginUrl}
                      </Text>
                      <ClipboardButton flexShrink={0} />
                    </HStack>
                  </ClipboardRoot>
                </Field>
              </Stack>
            </Box>

            {hasIdp && (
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
                    <Text>{t('networks.edit.sso.dangerZone.title')}</Text>
                  </HStack>
                  <Text color="fg.muted" textStyle="sm" mt={1}>
                    {t('networks.edit.sso.dangerZone.description')}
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
        title={t('networks.edit.sso.delete.confirmTitle')}
        description={t('networks.edit.sso.delete.confirmBody')}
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
