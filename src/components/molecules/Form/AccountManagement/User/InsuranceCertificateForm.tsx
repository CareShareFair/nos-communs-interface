import 'react-datepicker/dist/react-datepicker.min.css'

import {
  Alert,
  Box,
  Float,
  HStack,
  IconButton,
  Image,
  Input,
  Link,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react'
import { fileToBase64 } from '@utils/image'
import React, { forwardRef, useEffect } from 'react'
import DatePicker from 'react-datepicker'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import {
  FaDownload,
  FaFilePdf,
  FaHourglassHalf,
  FaTrashAlt,
} from 'react-icons/fa'
import { IoShieldCheckmark } from 'react-icons/io5'

import { InsuranceCertificateFormData } from '@/components/molecules/Form/Circles/CircleForm/types'
import { Field } from '@/components/ui/field'
import { FileUploadDropzone, FileUploadRoot } from '@/components/ui/file-upload'

const ChakraDateInput = forwardRef<HTMLInputElement, any>((props, ref) => (
  <Input {...props} ref={ref} />
))

type InsuranceCertificateFormProps = {
  user?: {
    insuranceCertificateDocument?: {
      validatedAt?: string | null
      expiresAt?: string | null
      contentUrl?: string | null
    } | null
  } | null
}

export const InsuranceCertificateForm = ({
  user,
}: InsuranceCertificateFormProps) => {
  const { t } = useTranslation()
  const {
    setValue,
    formState: { errors },
    watch,
  } = useFormContext<InsuranceCertificateFormData>()

  const insuranceCertificate = user?.insuranceCertificateDocument
  const existingFileUrl = insuranceCertificate?.contentUrl
  const [insuranceFilePreview, setInsuranceFilePreview] = React.useState<
    string | undefined
  >(undefined)
  const [insuranceExpiresAt, setInsuranceExpiresAt] =
    React.useState<Date | null>(
      insuranceCertificate?.expiresAt
        ? new Date(insuranceCertificate.expiresAt)
        : null
    )

  const watchedInsuranceExpiresAt = watch('insuranceExpiresAt')

  useEffect(() => {
    if (insuranceCertificate?.expiresAt && !watchedInsuranceExpiresAt) {
      setValue('insuranceExpiresAt', insuranceCertificate.expiresAt)
    }
  }, [insuranceCertificate, watchedInsuranceExpiresAt, setValue])

  const handleInsuranceFileChange = (file: File) => {
    fileToBase64(file)
      .then((insuranceFile) => {
        setValue('insuranceCertificateDocument', insuranceFile)
        setValue('removeInsuranceCertificate', false)
        setInsuranceFilePreview(insuranceFile.base64)
      })
      .catch(() => {
        // Handle error
      })
  }

  const handleInsuranceDelete = () => {
    setValue('insuranceCertificateDocument', null)
    setValue('removeInsuranceCertificate', true)
    setInsuranceFilePreview(undefined)
  }

  const formatDateToISO = (date: Date | null): string | undefined => {
    if (!date) return undefined
    return date.toISOString().split('T')[0]
  }

  const handleExpiresAtChange = (date: Date | null) => {
    setInsuranceExpiresAt(date)
    setValue('insuranceExpiresAt', formatDateToISO(date))
  }

  const isPdfFile = (url?: string) => {
    if (!url) return false
    return (
      url.toLowerCase().endsWith('.pdf') ||
      url.toLowerCase().includes('application/pdf')
    )
  }

  const currentFileUrl = insuranceFilePreview || existingFileUrl
  const hasFile = !!currentFileUrl
  const isValidated = !!insuranceCertificate?.validatedAt
  const hasFileButNotValidated = hasFile && !isValidated
  const hasFileAndValidated = hasFile && isValidated

  return (
    <VStack gap={4} alignItems="flex-start" w="full">
      {/* Message d'information selon l'état de validation */}
      {hasFileButNotValidated && (
        <Alert.Root status="info" colorPalette="brand" borderRadius="md">
          <Alert.Indicator>
            <FaHourglassHalf size={20} />
          </Alert.Indicator>
          <Alert.Content>
            <Alert.Title>
              {t(
                'accountManagement.my.profile.insuranceCertificate.pendingValidation.title'
              )}
            </Alert.Title>
            <Alert.Description>
              {t(
                'accountManagement.my.profile.insuranceCertificate.pendingValidation.description'
              )}
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}
      {hasFileAndValidated && (
        <Alert.Root status="success" colorPalette="green" borderRadius="md">
          <Alert.Indicator>
            <IoShieldCheckmark size={20} />
          </Alert.Indicator>
          <Alert.Content>
            <Alert.Title>
              {t(
                'accountManagement.my.profile.insuranceCertificate.validated.title'
              )}
            </Alert.Title>
            <Alert.Description>
              {t(
                'accountManagement.my.profile.insuranceCertificate.validated.description'
              )}
            </Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}
      <Field
        errorText={errors.insuranceCertificateDocument?.message}
        helperText={t('accountManagement.my.profile.insuranceCertificate.hint')}
      >
        <Stack direction={['column', 'row']} gap={6} w="full">
          {hasFile ? (
            <Box display="inline-block" pos="relative" w="full">
              {isPdfFile(currentFileUrl) ? (
                <Box
                  p={4}
                  border="1px solid"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="gray.50"
                  _dark={{ bg: 'gray.800', borderColor: 'gray.600' }}
                  w="full"
                >
                  <HStack gap={2} alignItems="center" justify="space-between">
                    <HStack gap={2} alignItems="center">
                      <FaFilePdf size={24} color="red" />
                      <Text fontSize="sm">
                        {t(
                          'accountManagement.my.profile.insuranceCertificate.fileUploaded'
                        )}
                      </Text>
                    </HStack>
                    {existingFileUrl && !insuranceFilePreview && (
                      <Link
                        href={existingFileUrl}
                        download
                        target="_blank"
                        rel="noopener noreferrer"
                        display="flex"
                        alignItems="center"
                        gap={2}
                        color="brand.fg"
                        _hover={{ color: 'blue.600' }}
                      >
                        <FaDownload />
                        {t(
                          'accountManagement.my.profile.insuranceCertificate.download'
                        )}
                      </Link>
                    )}
                  </HStack>
                </Box>
              ) : (
                <Box pos="relative" w="full">
                  <Image
                    src={currentFileUrl}
                    alt="Insurance certificate"
                    maxH="200px"
                    borderRadius="md"
                    w="auto"
                  />
                  {existingFileUrl && !insuranceFilePreview && (
                    <Box mt={2}>
                      <Link
                        href={existingFileUrl}
                        download
                        target="_blank"
                        rel="noopener noreferrer"
                        display="inline-flex"
                        alignItems="center"
                        gap={2}
                        color="brand.fg"
                        _hover={{ color: 'blue.600' }}
                      >
                        <FaDownload />
                        {t(
                          'accountManagement.my.profile.insuranceCertificate.download'
                        )}
                      </Link>
                    </Box>
                  )}
                </Box>
              )}
              <Float placement="top-end">
                <IconButton
                  size="sm"
                  rounded="full"
                  colorPalette="red"
                  color="white"
                  aria-label="remove insurance certificate"
                  onClick={handleInsuranceDelete}
                >
                  <FaTrashAlt />
                </IconButton>
              </Float>
            </Box>
          ) : (
            <FileUploadRoot
              accept={['application/pdf', 'image/*']}
              onFileChange={(e) => {
                if (e.acceptedFiles && e.acceptedFiles[0]) {
                  handleInsuranceFileChange(e.acceptedFiles[0])
                }
              }}
            >
              <FileUploadDropzone
                label={t(
                  'accountManagement.my.profile.insuranceCertificate.uploadLabel'
                )}
                description={t(
                  'accountManagement.my.profile.insuranceCertificate.uploadDescription'
                )}
              />
            </FileUploadRoot>
          )}
        </Stack>
      </Field>

      <Field
        label={t(
          'accountManagement.my.profile.insuranceCertificate.expiresAt.label'
        )}
        errorText={errors.insuranceExpiresAt?.message}
        helperText={t(
          'accountManagement.my.profile.insuranceCertificate.expiresAt.hint'
        )}
      >
        <DatePicker
          selected={insuranceExpiresAt}
          onChange={handleExpiresAtChange}
          customInput={<ChakraDateInput />}
          placeholderText={t(
            'accountManagement.my.profile.insuranceCertificate.expiresAt.placeholder'
          )}
          dateFormat="dd/MM/yyyy"
          isClearable
        />
      </Field>
    </VStack>
  )
}
