import { Heading, PinInput, Span, Stack, Text, VStack } from '@chakra-ui/react'
import type { UseFormReturn } from 'react-hook-form'
import { Controller } from 'react-hook-form'
import { Trans, useTranslation } from 'react-i18next'
import { LuArrowRight } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'

import { LoginPrimaryButton } from './LoginPrimaryButton'

interface OtpFormValues {
  otp: string
}

interface LoginOtpStepProps {
  form: UseFormReturn<OtpFormValues>
  /** Address the code was sent for, echoed back to the user. */
  email: string
  /** Bumped to force a fresh PinInput, so a failed code is not left in the boxes. */
  uiKey: number
  submitting: boolean
  onSubmit: () => void
  onBack: () => void
}

const otpDigitsToValue = (raw: string | undefined) => {
  const digits = (raw ?? '').replace(/\D/g, '').slice(0, 6)
  return Array.from({ length: 6 }, (_, i) => digits[i] ?? '')
}

/**
 * Two-factor step. Extracted verbatim from loginForm when the email-first flow was introduced —
 * behaviour is unchanged, including the auto-submit once six digits are entered.
 */
export const LoginOtpStep = ({
  form,
  email,
  uiKey,
  submitting,
  onSubmit,
  onBack,
}: LoginOtpStepProps) => {
  const { t } = useTranslation()

  return (
    <Stack gap={{ base: 6, md: 8 }} w="full">
      <Stack gap={{ base: 2, md: 3 }} textAlign="center">
        <Heading size={{ base: 'xl', md: '2xl' }} fontWeight="semibold">
          {t('login.form.otp.stepTitle')}
        </Heading>
        <Text color="fg.muted" fontSize="sm" textWrap="balance">
          <Trans
            i18nKey="login.form.otp.stepLead"
            values={{ email }}
            components={{
              strong: <Span color="fg" fontWeight="semibold" />,
            }}
          />
        </Text>
      </Stack>

      <VStack gap={4} w="full" align="center">
        <Controller
          control={form.control}
          name="otp"
          rules={{
            validate: (value) =>
              /^\d{6}$/.test((value ?? '').replace(/\s+/g, '')) ||
              t('login.form.otp.invalid'),
          }}
          render={({ field, fieldState }) => (
            <Field
              invalid={fieldState.invalid}
              errorText={fieldState.error?.message}
              helperText={t('login.form.otp.stepHint')}
            >
              <PinInput.Root
                key={uiKey}
                otp
                size="xl"
                placeholder=""
                value={otpDigitsToValue(field.value)}
                onValueChange={({ valueAsString }) =>
                  field.onChange(valueAsString)
                }
                onValueComplete={() => {
                  if (!submitting) {
                    onSubmit()
                  }
                }}
              >
                <PinInput.HiddenInput
                  name={field.name}
                  onBlur={field.onBlur}
                  autoComplete="one-time-code"
                />
                <PinInput.Control>
                  <PinInput.Input index={0} />
                  <PinInput.Input index={1} />
                  <PinInput.Input index={2} />
                  <PinInput.Input index={3} />
                  <PinInput.Input index={4} />
                  <PinInput.Input index={5} />
                </PinInput.Control>
              </PinInput.Root>
            </Field>
          )}
        />
      </VStack>

      <Stack gap={3} w="full">
        <LoginPrimaryButton loading={submitting}>
          {t('login.form.otp.submitStep2')}
          <LuArrowRight />
        </LoginPrimaryButton>
        <Button
          variant="ghost"
          w="full"
          type="button"
          disabled={submitting}
          onClick={onBack}
        >
          {t('login.form.otp.back')}
        </Button>
      </Stack>
    </Stack>
  )
}
