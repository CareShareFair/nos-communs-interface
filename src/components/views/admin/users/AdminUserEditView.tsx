import { useApolloClient, useMutation, useQuery } from '@apollo/client/react'
import {
  Box,
  Button,
  Container,
  Field,
  Fieldset,
  Flex,
  HStack,
  IconButton,
  Image,
  Input,
  Link as ChakraLink,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react'
import { Avatar } from '@chakra-ui/react'
import { Base64File, base64ToFile } from '@utils/image'
import React, { forwardRef, useState } from 'react'
import DatePicker from 'react-datepicker'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaCheckCircle, FaDownload, FaFilePdf, FaInfo } from 'react-icons/fa'
import {
  LuArrowLeft,
  LuMail,
  LuMapPin,
  LuPhone,
  LuSave,
  LuUser,
} from 'react-icons/lu'
import { toast } from 'react-toastify'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { useAuth } from '@/auth/useAuth'
import { useAssistantPageContext } from '@/components/admin/assistant/assistantPageContext'
import { GenderForm } from '@/components/atoms/Form/GenderForm'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { AdminPageHeader } from '@/components/molecules/Admin/Header'
import { UserAvatarForm } from '@/components/molecules/Form/AccountManagement/User/UserAvatarForm'
import { ImpersonateUserButton } from '@/components/molecules/Table/User/ImpersonateUserButton'
import { InputGroup } from '@/components/ui/input-group'
import { Switch } from '@/components/ui/switch'
import { Tooltip } from '@/components/ui/tooltip'
import {
  AdminUserEditUsersDocument,
  AdminUserEditUsersQuery,
  AdminUserEditUsersQueryVariables,
  UpdateUserDocument,
  UserForm__UserAvatarFragment,
} from '@/graphql/api/generated'
import { AdminRoutes, UserRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link, useParams } from '@/routing'

type UserFormData = {
  firstname: string
  lastname: string
  bio?: string
  email: string
  gender: string
  settings: {
    language: string
  }
  city?: string
  postalCode?: string
  phoneNumber?: string
  confirmed: boolean
  avatar?: Base64File | null
  removeAvatar?: boolean
  countryCode?: number
  nationalNumber?: string
  insuranceCertificateIsValid?: boolean
  insuranceExpiresAt?: string
}

export const AdminUserEditView = () => {
  const { t, i18n } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const client = useApolloClient()

  const { data, loading, error } = useQuery<
    AdminUserEditUsersQuery,
    AdminUserEditUsersQueryVariables
  >(AdminUserEditUsersDocument, {
    variables: {
      id: generatePath(UserRoutes.IRI, { slug: slug! }),
    },
    skip: !slug,
  })

  const [updateUser] = useMutation(UpdateUserDocument, {
    update() {
      refetchActiveApolloQueries(client)
    },
  })

  const { user: currentUser } = useAuth()
  const user = data?.user
  useAssistantPageContext({
    kind: 'user',
    id: user?._Id,
    label: user
      ? [user.firstname, user.lastname].filter(Boolean).join(' ')
      : null,
  })
  const isAdmin = currentUser?.roles?.some(
    (role: string) => role === 'ROLE_ADMIN'
  )
  const canImpersonate = isAdmin && currentUser?.id !== user?.id

  const methods = useForm<UserFormData>({
    defaultValues: user
      ? {
          firstname: user.firstname || '',
          lastname: user.lastname,
          email: user.email,
          city: user.city || '',
          postalCode: user.postalCode || '',
          phoneNumber:
            (typeof user.phoneNumber === 'object' &&
              user.phoneNumber?.nationalNumber) ||
            '',
          gender: user.gender || '',
          confirmed: user.confirmed,
          avatar: null,
          removeAvatar: false,
        }
      : undefined,
  })

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
    setValue,
  } = methods

  const confirmedValue = watch('confirmed')
  const gender = watch('gender')
  const [insuranceCertificateIsValid, setInsuranceCertificateIsValid] =
    useState<boolean>(false)
  const [insuranceExpiresAt, setInsuranceExpiresAt] = useState<Date | null>(
    null
  )

  const ChakraDateInput = forwardRef<HTMLInputElement, any>((props, ref) => (
    <Input {...props} ref={ref} />
  ))

  const formatDateToISO = (date: Date | null): string | undefined => {
    if (!date) return undefined
    return date.toISOString().split('T')[0]
  }

  // Update default values when user is loaded
  React.useEffect(() => {
    if (user) {
      reset({
        firstname: user.firstname || '',
        lastname: user.lastname,
        email: user.email,
        city: user.city || '',
        postalCode: user.postalCode || '',
        phoneNumber:
          (typeof user.phoneNumber === 'object' &&
            user.phoneNumber?.nationalNumber) ||
          '',
        gender: user.gender || '',
        confirmed: user.confirmed,
        avatar: null,
        removeAvatar: false,
      })

      const insuranceCert = (user as any)?.insuranceCertificateDocument
      if (insuranceCert?.validatedAt) {
        setInsuranceCertificateIsValid(true)
        setValue('insuranceCertificateIsValid', true)
      } else {
        setInsuranceCertificateIsValid(false)
        setValue('insuranceCertificateIsValid', false)
      }
      if (insuranceCert?.expiresAt) {
        const expiresDate = new Date(insuranceCert.expiresAt)
        setInsuranceExpiresAt(expiresDate)
        setValue('insuranceExpiresAt', insuranceCert.expiresAt)
      } else {
        setInsuranceExpiresAt(null)
      }
    }
  }, [user, reset, setValue])

  const onSubmit = async (data: UserFormData) => {
    if (!user) {
      console.error('❌ No user data available')
      return
    }

    try {
      // Prepare data for mutation
      const { avatar, removeAvatar, phoneNumber, confirmed, ...restData } = data

      // Convert avatar Base64File to File if necessary
      let avatarFile: File | null = null
      if (avatar && 'base64' in avatar) {
        avatarFile = base64ToFile(avatar as Base64File)
        console.log('✅ Avatar converted from Base64File to File:', avatarFile)
      } else if (removeAvatar) {
        avatarFile = null
        console.log('🗑️ Avatar removed')
      }

      // Filter fields supported by updateUserInput
      const updateUserInput = {
        id: user.id,
        avatar: avatarFile,
        insuranceCertificateIsValid: data.insuranceCertificateIsValid,
        insuranceExpiresAt: formatDateToISO(insuranceExpiresAt) || undefined,
        ...restData, // firstname, lastname, email, city, postalCode, gender
      }

      console.log('📤 Sending updateUser mutation with:', updateUserInput)
      console.log('⚠️ Excluded fields (not supported by updateUserInput):', {
        phoneNumber,
        confirmed,
      })

      await updateUser({
        variables: {
          input: updateUserInput,
        },
      }).then((response) => {
        if (response.data?.updateUser?.user) {
          console.log(
            '✅ User updated successfully:',
            response.data.updateUser.user
          )
          toast.success(
            t('admin:accountManagement.users.edit.success', {
              context: gender,
            })
          )
        } else {
          console.warn('⚠️ Unexpected mutation response:', response)
          toast.error(
            t('admin:accountManagement.users.edit.error', {
              context: gender,
            })
          )
        }
      })
    } catch (error) {
      console.error('❌ Error while updating user:', error)
      toast.error(
        t('admin:accountManagement.users.edit.error', {
          context: gender,
        })
      )
    }
  }

  if (loading) {
    return <FullScreenLoader />
  }

  if (error || !user) {
    return (
      <Container maxW="full" py="8">
        <Text color="red.500">
          {error
            ? t('global:error')
            : t('admin:accountManagement.users.edit.userNotFound', {
                context: user?.gender,
              })}
        </Text>
      </Container>
    )
  }

  return (
    <>
      <Meta
        title={`${t('admin:actions.edit')} ${user.firstname} ${user.lastname} - ${t('admin:accountManagement.users.title')}`}
      />
      <AdminPageHeader
        title={`${t('admin:actions.edit')} ${user.firstname} ${user.lastname}`}
        subtitle={user.email}
        actions={
          <Flex gap="2">
            <Button variant="outline" asChild>
              <Link to={AdminRoutes.Users}>
                <LuArrowLeft />
                {t('global:back')}
              </Link>
            </Button>
            {canImpersonate && (
              <ImpersonateUserButton user={user} variant="icon" />
            )}
          </Flex>
        }
      />
      <Container maxW="4xl" py="8">
        <FormProvider {...methods}>
          <form onSubmit={handleSubmit(onSubmit)}>
            <Stack gap="10">
              {/* Section Photo de profil */}
              <Fieldset.Root size="lg" flexDir={{ base: 'column', md: 'row' }}>
                <Stack flex="1" maxW="2xl">
                  <Fieldset.Legend textStyle="xl">
                    {t('admin:accountManagement.users.edit.profilePhoto')}
                  </Fieldset.Legend>
                  <Fieldset.HelperText>
                    {t('admin:accountManagement.users.edit.profilePhotoDesc', {
                      context: gender,
                    })}
                  </Fieldset.HelperText>
                </Stack>
                <Fieldset.Content
                  flex="1"
                  alignItems="flex-start"
                  mt={{ md: '0' }}
                >
                  <UserAvatarForm avatar={user.avatar} />
                </Fieldset.Content>
              </Fieldset.Root>

              {/* Section Informations personnelles */}
              <Fieldset.Root size="lg" flexDir={{ base: 'column', md: 'row' }}>
                <Stack flex="1" maxW="2xl">
                  <Fieldset.Legend textStyle="xl">
                    {t('admin:accountManagement.users.edit.personalInfo')}
                  </Fieldset.Legend>
                  <Fieldset.HelperText>
                    {t('admin:accountManagement.users.edit.personalInfoDesc', {
                      context: gender,
                    })}
                  </Fieldset.HelperText>
                </Stack>
                <Fieldset.Content
                  flex="1"
                  alignItems="flex-start"
                  mt={{ md: '0' }}
                >
                  <Stack gap="6" width="full">
                    <Stack
                      direction={{
                        base: 'column',
                        sm: 'row',
                      }}
                      gap="4"
                    >
                      <Field.Root invalid={!!errors.firstname} flex="1">
                        <Field.Label>
                          {t('admin:accountManagement.users.table.firstname')}
                          <Field.RequiredIndicator />
                        </Field.Label>
                        <Input
                          {...register('firstname', {
                            required: t('validation:required'),
                          })}
                          placeholder={t(
                            'admin:accountManagement.users.table.firstname'
                          )}
                        />
                        {errors.firstname && (
                          <Field.ErrorText>
                            {errors.firstname.message}
                          </Field.ErrorText>
                        )}
                      </Field.Root>

                      <Field.Root invalid={!!errors.lastname} flex="1">
                        <Field.Label>
                          {t('admin:accountManagement.users.table.lastname')}
                          <Field.RequiredIndicator />
                        </Field.Label>
                        <Input
                          {...register('lastname', {
                            required: t('validation:required'),
                          })}
                          placeholder={t(
                            'admin:accountManagement.users.table.lastname'
                          )}
                        />
                        {errors.lastname && (
                          <Field.ErrorText>
                            {errors.lastname.message}
                          </Field.ErrorText>
                        )}
                      </Field.Root>
                    </Stack>

                    <Field.Root invalid={!!errors.gender}>
                      <Field.Label>
                        {t('admin:accountManagement.users.edit.gender.label')}
                      </Field.Label>
                      <GenderForm
                        register={register('gender')}
                        required={false}
                      />
                      {errors.gender && (
                        <Field.ErrorText>
                          {errors.gender.message}
                        </Field.ErrorText>
                      )}
                    </Field.Root>
                  </Stack>
                </Fieldset.Content>
              </Fieldset.Root>

              {/* Section Informations de contact */}
              <Fieldset.Root size="lg" flexDir={{ base: 'column', md: 'row' }}>
                <Stack flex="1" maxW="2xl">
                  <Fieldset.Legend textStyle="xl">
                    {t('admin:accountManagement.users.edit.contactInfo')}
                  </Fieldset.Legend>
                  <Fieldset.HelperText>
                    {t('admin:accountManagement.users.edit.contactInfoDesc', {
                      context: gender,
                    })}
                  </Fieldset.HelperText>
                </Stack>
                <Fieldset.Content
                  flex="1"
                  alignItems="flex-start"
                  mt={{ md: '0' }}
                >
                  <Stack gap="6" width="full">
                    <Field.Root invalid={!!errors.email}>
                      <Field.Label>
                        {t('admin:accountManagement.users.table.email')}
                        <Field.RequiredIndicator />
                      </Field.Label>
                      <Input
                        {...register('email', {
                          required: t('validation:required'),
                          pattern: {
                            value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                            message: t('validation:invalidEmail'),
                          },
                        })}
                        type="email"
                        placeholder={t(
                          'admin:accountManagement.users.table.email'
                        )}
                      />
                      {errors.email && (
                        <Field.ErrorText>
                          {errors.email.message}
                        </Field.ErrorText>
                      )}
                    </Field.Root>

                    <Field.Root invalid={!!errors.phoneNumber}>
                      <Field.Label>
                        {t('admin:accountManagement.users.edit.phone')}
                      </Field.Label>
                      <InputGroup startElement={<LuPhone />}>
                        <Input
                          {...register('phoneNumber')}
                          type="tel"
                          placeholder={t(
                            'admin:accountManagement.users.edit.phonePlaceholder'
                          )}
                        />
                      </InputGroup>
                      {errors.phoneNumber && (
                        <Field.ErrorText>
                          {errors.phoneNumber.message}
                        </Field.ErrorText>
                      )}
                    </Field.Root>
                  </Stack>
                </Fieldset.Content>
              </Fieldset.Root>

              {/* Section Adresse */}
              <Fieldset.Root size="lg" flexDir={{ base: 'column', md: 'row' }}>
                <Stack flex="1" maxW="2xl">
                  <Fieldset.Legend textStyle="xl">
                    {t('admin:accountManagement.users.edit.address')}
                  </Fieldset.Legend>
                  <Fieldset.HelperText>
                    {t('admin:accountManagement.users.edit.addressDesc', {
                      context: gender,
                    })}
                  </Fieldset.HelperText>
                </Stack>
                <Fieldset.Content
                  flex="1"
                  alignItems="flex-start"
                  mt={{ md: '0' }}
                >
                  <Stack gap="6" width="full">
                    <Stack
                      direction={{
                        base: 'column',
                        sm: 'row',
                      }}
                      gap="4"
                    >
                      <Field.Root invalid={!!errors.postalCode} flex="1">
                        <Field.Label>
                          {t('admin:accountManagement.users.edit.postalCode')}
                        </Field.Label>
                        <Input
                          {...register('postalCode')}
                          placeholder={t(
                            'admin:accountManagement.users.edit.postalCodePlaceholder'
                          )}
                        />
                        {errors.postalCode && (
                          <Field.ErrorText>
                            {errors.postalCode.message}
                          </Field.ErrorText>
                        )}
                      </Field.Root>

                      <Field.Root invalid={!!errors.city} flex="2">
                        <Field.Label>
                          {t('admin:accountManagement.users.edit.city')}
                        </Field.Label>
                        <Input
                          {...register('city')}
                          placeholder={t(
                            'admin:accountManagement.users.edit.cityPlaceholder'
                          )}
                        />
                        {errors.city && (
                          <Field.ErrorText>
                            {errors.city.message}
                          </Field.ErrorText>
                        )}
                      </Field.Root>
                    </Stack>
                  </Stack>
                </Fieldset.Content>
              </Fieldset.Root>

              {/* Section Assurance */}
              <Fieldset.Root size="lg" flexDir={{ base: 'column', md: 'row' }}>
                <Stack flex="1" maxW="2xl">
                  <Fieldset.Legend textStyle="xl">
                    {t(
                      'accountManagement.my.profile.insuranceCertificate.title'
                    )}
                  </Fieldset.Legend>
                  <Fieldset.HelperText>
                    {t(
                      'admin:accountManagement.users.edit.insuranceCertificate.description'
                    )}
                  </Fieldset.HelperText>
                </Stack>
                <Fieldset.Content
                  flex="1"
                  alignItems="flex-start"
                  mt={{ md: '0' }}
                >
                  <VStack gap={4} alignItems="flex-start" w="full">
                    {(() => {
                      const insuranceCertificate = (user as any)
                        ?.insuranceCertificateDocument
                      const hasFile = !!insuranceCertificate?.contentUrl

                      return (
                        <>
                          {hasFile && (
                            <Field.Root>
                              <Field.Label>
                                {t(
                                  'accountManagement.my.profile.insuranceCertificate.label'
                                )}
                              </Field.Label>
                              <Box w="full">
                                {(insuranceCertificate?.contentUrl || '')
                                  .toLowerCase()
                                  .endsWith('.pdf') ||
                                (insuranceCertificate?.contentUrl || '')
                                  .toLowerCase()
                                  .includes('application/pdf') ? (
                                  <Box
                                    p={4}
                                    border="1px solid"
                                    borderColor="gray.300"
                                    borderRadius="md"
                                    bg="gray.50"
                                    _dark={{
                                      bg: 'gray.800',
                                      borderColor: 'gray.600',
                                    }}
                                    w="full"
                                  >
                                    <HStack
                                      gap={2}
                                      alignItems="center"
                                      justify="space-between"
                                    >
                                      <HStack gap={2} alignItems="center">
                                        <FaFilePdf size={24} color="red" />
                                        <Text fontSize="sm">
                                          {t(
                                            'accountManagement.my.profile.insuranceCertificate.fileUploaded'
                                          )}
                                        </Text>
                                      </HStack>
                                      <ChakraLink
                                        href={insuranceCertificate?.contentUrl}
                                        download
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        display="flex"
                                        alignItems="center"
                                        gap={2}
                                        color="blue.500"
                                        _hover={{ color: 'blue.600' }}
                                      >
                                        <FaDownload />
                                        {t(
                                          'accountManagement.my.profile.insuranceCertificate.download'
                                        )}
                                      </ChakraLink>
                                    </HStack>
                                  </Box>
                                ) : (
                                  <Box>
                                    <Image
                                      src={insuranceCertificate?.contentUrl}
                                      alt="Insurance certificate"
                                      maxH="200px"
                                      borderRadius="md"
                                      w="auto"
                                    />
                                    <Box mt={2}>
                                      <ChakraLink
                                        href={insuranceCertificate?.contentUrl}
                                        download
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        display="inline-flex"
                                        alignItems="center"
                                        gap={2}
                                        color="blue.500"
                                        _hover={{ color: 'blue.600' }}
                                      >
                                        <FaDownload />
                                        {t(
                                          'accountManagement.my.profile.insuranceCertificate.download'
                                        )}
                                      </ChakraLink>
                                    </Box>
                                  </Box>
                                )}
                              </Box>
                            </Field.Root>
                          )}
                          <SimpleGrid
                            columns={{ base: 1, md: 2 }}
                            gap={4}
                            w="full"
                          >
                            <Field.Root>
                              <Field.Label>
                                {t(
                                  'admin:accountManagement.users.edit.insuranceCertificate.validation.label'
                                )}
                              </Field.Label>
                              <Field.HelperText>
                                {t(
                                  'admin:accountManagement.users.edit.insuranceCertificate.validation.hint'
                                )}
                              </Field.HelperText>
                              <VStack gap={2} alignItems="flex-start" w="full">
                                {insuranceCertificateIsValid ? (
                                  <Box w="full">
                                    <Text fontSize="sm" color="fg.muted" mb={2}>
                                      {t(
                                        'admin:accountManagement.users.edit.insuranceCertificate.validation.validated'
                                      )}
                                    </Text>
                                    <Button
                                      variant="outline"
                                      colorPalette="gray"
                                      size="sm"
                                      onClick={() => {
                                        setInsuranceCertificateIsValid(false)
                                        setValue(
                                          'insuranceCertificateIsValid',
                                          false
                                        )
                                      }}
                                    >
                                      {t(
                                        'admin:accountManagement.users.edit.insuranceCertificate.validation.unvalidate'
                                      )}
                                    </Button>
                                  </Box>
                                ) : (
                                  <Button
                                    colorPalette="green"
                                    onClick={() => {
                                      setInsuranceCertificateIsValid(true)
                                      setValue(
                                        'insuranceCertificateIsValid',
                                        true
                                      )
                                    }}
                                    disabled={!hasFile}
                                  >
                                    <FaCheckCircle />
                                    {t(
                                      'admin:accountManagement.users.edit.insuranceCertificate.validation.validate'
                                    )}
                                  </Button>
                                )}
                              </VStack>
                            </Field.Root>
                            <Field.Root>
                              <Field.Label>
                                {t(
                                  'accountManagement.my.profile.insuranceCertificate.expiresAt.label'
                                )}
                              </Field.Label>
                              <Field.HelperText>
                                {t(
                                  'accountManagement.my.profile.insuranceCertificate.expiresAt.hint'
                                )}
                              </Field.HelperText>
                              <DatePicker
                                selected={insuranceExpiresAt}
                                onChange={(date) => {
                                  setInsuranceExpiresAt(date)
                                  setValue(
                                    'insuranceExpiresAt',
                                    formatDateToISO(date) || undefined
                                  )
                                }}
                                customInput={<ChakraDateInput />}
                                placeholderText={t(
                                  'accountManagement.my.profile.insuranceCertificate.expiresAt.placeholder'
                                )}
                                dateFormat="dd/MM/yyyy"
                                isClearable
                                minDate={new Date()}
                              />
                            </Field.Root>
                          </SimpleGrid>
                        </>
                      )
                    })()}
                  </VStack>
                </Fieldset.Content>
              </Fieldset.Root>

              {/* Section Paramètres du compte */}
              <Fieldset.Root size="lg" flexDir={{ base: 'column', md: 'row' }}>
                <Stack flex="1" maxW="2xl">
                  <Fieldset.Legend textStyle="xl">
                    {t('admin:accountManagement.users.edit.accountSettings')}
                  </Fieldset.Legend>
                  <Fieldset.HelperText>
                    {t(
                      'admin:accountManagement.users.edit.accountSettingsDesc',
                      { context: gender }
                    )}
                  </Fieldset.HelperText>
                </Stack>
                <Fieldset.Content
                  flex="1"
                  alignItems="flex-start"
                  mt={{ md: '0' }}
                >
                  <Stack gap="6" width="full">
                    <Field.Root>
                      <Field.Label>
                        {t(
                          'admin:accountManagement.users.edit.accountConfirmed'
                        )}
                      </Field.Label>
                      <Switch
                        checked={confirmedValue}
                        onCheckedChange={(details) =>
                          setValue('confirmed', details.checked)
                        }
                        colorPalette={confirmedValue ? 'green' : 'gray'}
                      >
                        {confirmedValue
                          ? t('admin:accountManagement.users.edit.confirmed', {
                              context: gender,
                            })
                          : t(
                              'admin:accountManagement.users.edit.notConfirmed',
                              { context: gender }
                            )}
                      </Switch>
                      <Field.HelperText>
                        {t(
                          'admin:accountManagement.users.edit.confirmationHelper',
                          { context: gender }
                        )}
                      </Field.HelperText>
                    </Field.Root>
                  </Stack>
                </Fieldset.Content>
              </Fieldset.Root>

              {/* Actions */}
              <Stack direction="row" justify="flex-end" gap="3" pt="6">
                <Button variant="outline" asChild>
                  <Link to={AdminRoutes.Users}>{t('global:cancel')}</Link>
                </Button>
                <Button
                  type="submit"
                  loading={isSubmitting}
                  colorPalette="brand"
                  size="md"
                >
                  <LuSave />
                  {t('global:save')}
                </Button>
              </Stack>
            </Stack>
          </form>
        </FormProvider>
      </Container>
    </>
  )
}
