import {
  Box,
  Field,
  HStack,
  Input,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { withContextRequestHeader } from '@/auth/contextRequestHeader'
import { useAuth } from '@/auth/useAuth'
import { ImageDropzoneForm } from '@/components/atoms/Form/ImageDropzoneForm'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DialogBackdrop,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import { env } from '@/config/env'
import { useMercureSse } from '@/hooks/useMercureSse'
import { useMercureSubscribeToken } from '@/hooks/useMercureSubscribeToken'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate } from '@/routing'
import { Base64File, fileToBase64 } from '@/utils/image'

type FormValues = {
  name: string
  description?: string
  logo?: Base64File
  isDemo: boolean
}

export type DuplicateNetworkFromTemplateModalProps = {
  isOpen: boolean
  onClose: () => void
  templateNetworkId: string
  templateName: string
  onDuplicated?: () => void
}

type NetworkDuplicationSsePayload = {
  type?: string
  requestId?: string
  state?: string
  processed?: number
  total?: number
  phase?: string
  error?: string
  targetNetworkSlug?: string
}

type StatusPayload = {
  state: string
  processed: number
  total: number
  phase?: string | null
  error?: string | null
  targetNetworkSlug?: string | null
}

export const DuplicateNetworkFromTemplateModal = ({
  isOpen,
  onClose,
  templateNetworkId,
  templateName,
  onDuplicated,
}: DuplicateNetworkFromTemplateModalProps) => {
  const { t, i18n } = useTranslation()
  const { token } = useAuth()
  const navigate = useNavigate()
  const [logoPreview, setLogoPreview] = useState<string | false>(false)
  const [isImageModalOpen, setIsImageModalOpen] = useState(false)
  const [requestId, setRequestId] = useState<string | null>(null)
  const [jobRunning, setJobRunning] = useState(false)
  const [progress, setProgress] = useState({ processed: 0, total: 100 })
  const [phase, setPhase] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const requestIdRef = useRef<string | null>(null)
  const finishedRef = useRef(false)

  const methods = useForm<FormValues>({
    defaultValues: {
      name: `${templateName} (copy)`,
      description: '',
      logo: undefined,
      isDemo: false,
    },
  })

  const { handleSubmit, reset, watch, setValue } = methods

  useEffect(() => {
    if (isOpen && templateName) {
      reset({
        name: `${templateName} (copy)`,
        description: '',
        logo: undefined,
        isDemo: false,
      })
      setLogoPreview(false)
      setRequestId(null)
      requestIdRef.current = null
      finishedRef.current = false
      setJobRunning(false)
      setProgress({ processed: 0, total: 100 })
      setPhase(null)
      setErrorMessage(null)
    }
  }, [isOpen, templateName, reset])

  useEffect(() => {
    requestIdRef.current = requestId
  }, [requestId])

  const { token: mercureToken, topics } = useMercureSubscribeToken(
    isOpen ? token : null
  )

  const duplicationTopics = useMemo(
    () => topics.filter((tp) => tp.includes('/network-duplication')),
    [topics]
  )

  const finishSuccess = useCallback(
    (slug: string) => {
      if (finishedRef.current) return
      finishedRef.current = true
      setJobRunning(false)
      toast.success(t('admin:networks.duplicate.success'))
      onDuplicated?.()
      onClose()
      // Use setTimeout to allow the modal closing transition and cleanup to happen before navigation
      setTimeout(() => {
        navigate(generatePath(AdminRoutes.NetworkDetail, { slug }))
      }, 150)
    },
    [navigate, onClose, onDuplicated, t]
  )

  const applyStatus = useCallback(
    (status: StatusPayload | null) => {
      if (!status) return
      setProgress({
        processed: status.processed ?? 0,
        total: Math.max(1, status.total ?? 100),
      })
      setPhase(status.phase ?? status.state ?? null)
      if (status.state === 'failed') {
        setErrorMessage(
          status.error ?? t('admin:networks.duplicate.errorGeneric')
        )
        setJobRunning(false)
        return
      }
      if (status.state === 'completed' && status.targetNetworkSlug) {
        finishSuccess(status.targetNetworkSlug)
      }
    },
    [finishSuccess, t]
  )

  const fetchStatus = useCallback(
    async (rid: string) => {
      if (!token) return
      const headers = withContextRequestHeader({
        Authorization: `Bearer ${token}`,
        ...(i18n.language ? { 'Accept-Language': i18n.language } : {}),
      })
      const res = await fetch(
        `${env.API_URL}/admin/networks/duplicate-from-template/status/${encodeURIComponent(rid)}`,
        { headers }
      )
      if (!res.ok) return
      const json = (await res.json()) as { status?: StatusPayload }
      if (json.status) applyStatus(json.status)
    },
    [applyStatus, i18n.language, token]
  )

  useEffect(() => {
    if (!requestId || !jobRunning || !token) return
    void fetchStatus(requestId)
    pollRef.current = setInterval(() => {
      void fetchStatus(requestId)
    }, 2000)
    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current)
        pollRef.current = null
      }
    }
  }, [requestId, jobRunning, token, fetchStatus])

  useMercureSse({
    topics: duplicationTopics,
    mercureToken: mercureToken,
    enabled:
      isOpen && jobRunning && !!mercureToken && duplicationTopics.length > 0,
    onData: (raw) => {
      let payload: NetworkDuplicationSsePayload
      try {
        payload = JSON.parse(raw) as NetworkDuplicationSsePayload
      } catch {
        return
      }
      if (payload.type !== 'network_duplication') return
      if (!requestIdRef.current || payload.requestId !== requestIdRef.current) {
        return
      }
      const total = Math.max(1, payload.total ?? 100)
      const processed = Math.min(total, payload.processed ?? 0)
      setProgress({ processed, total })
      setPhase(payload.phase ?? payload.state ?? null)
      if (payload.state === 'failed') {
        setErrorMessage(
          payload.error ?? t('admin:networks.duplicate.errorGeneric')
        )
        setJobRunning(false)
      }
      if (payload.state === 'completed' && payload.targetNetworkSlug) {
        finishSuccess(payload.targetNetworkSlug)
      }
    },
  })

  const onSubmit = async (data: FormValues) => {
    if (!token) {
      toast.error(t('admin:networks.duplicate.errorAuth'))
      return
    }
    setErrorMessage(null)
    setJobRunning(true)
    try {
      const headers = withContextRequestHeader({
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(i18n.language ? { 'Accept-Language': i18n.language } : {}),
      })
      const body: Record<string, unknown> = {
        sourceNetworkId: templateNetworkId,
        name: data.name.trim(),
        description: data.description?.trim() || null,
        isDemo: data.isDemo,
      }
      if (data.logo?.base64) {
        body.logoDataUri = data.logo.base64
      }
      const res = await fetch(
        `${env.API_URL}/admin/networks/duplicate-from-template`,
        { method: 'POST', headers, body: JSON.stringify(body) }
      )
      if (!res.ok) {
        const text = await res.text()
        throw new Error(text || `HTTP ${res.status}`)
      }
      const json = (await res.json()) as { requestId?: string }
      if (!json.requestId) {
        throw new Error('Missing requestId')
      }
      finishedRef.current = false
      setRequestId(json.requestId)
      requestIdRef.current = json.requestId
      setPhase('queued')
    } catch (e) {
      setJobRunning(false)
      setErrorMessage(
        e instanceof Error
          ? e.message
          : t('admin:networks.duplicate.errorGeneric')
      )
      toast.error(t('admin:networks.duplicate.startError'))
    }
  }

  const pct = Math.round(
    (progress.processed / Math.max(1, progress.total)) * 100
  )

  return (
    <DialogRoot
      open={isOpen}
      onOpenChange={({ open }) => {
        if (!open && !isImageModalOpen && !jobRunning) {
          onClose()
        }
      }}
      closeOnInteractOutside={!jobRunning}
      modal={true}
    >
      <DialogContent maxW="lg">
        <DialogHeader>
          {t('admin:networks.duplicate.title', { name: templateName })}
        </DialogHeader>
        <DialogCloseTrigger disabled={jobRunning} />
        <FormProvider {...methods}>
          <form onSubmit={handleSubmit(onSubmit)}>
            <DialogBody>
              <VStack gap={5} align="stretch">
                {errorMessage ? (
                  <Text color="red.500" fontSize="sm">
                    {errorMessage}
                  </Text>
                ) : null}

                <Field.Root required>
                  <Field.Label>{t('admin:networks.fields.name')}</Field.Label>
                  <Input
                    {...methods.register('name', { required: true })}
                    disabled={jobRunning}
                  />
                </Field.Root>

                <Field.Root>
                  <Field.Label>
                    {t('admin:networks.fields.description')}
                  </Field.Label>
                  <Textarea
                    {...methods.register('description')}
                    disabled={jobRunning}
                  />
                </Field.Root>

                <Field.Root>
                  <Field.Label>{t('admin:networks.fields.logo')}</Field.Label>
                  <Box
                    opacity={jobRunning ? 0.5 : 1}
                    pointerEvents={jobRunning ? 'none' : 'auto'}
                  >
                    <ImageDropzoneForm
                      onFileChange={(file, closeModal) => {
                        setIsImageModalOpen(false)
                        void fileToBase64(file).then((b64) => {
                          setValue('logo', b64)
                          setLogoPreview(b64.base64)
                          closeModal()
                        })
                      }}
                      onDelete={() => {
                        setValue('logo', undefined)
                        setLogoPreview(false)
                      }}
                      preview={logoPreview}
                      aspectRatio={1}
                      maxFiles={1}
                      onImageModalOpenChange={setIsImageModalOpen}
                      directFileUpload
                    />
                  </Box>
                </Field.Root>

                <Checkbox
                  checked={watch('isDemo')}
                  onCheckedChange={(d) => setValue('isDemo', !!d.checked)}
                  disabled={jobRunning}
                >
                  {t('admin:networks.duplicate.isDemoLabel')}
                </Checkbox>

                {jobRunning ? (
                  <VStack align="stretch" gap={2}>
                    <HStack justify="space-between">
                      <Text fontSize="sm" fontWeight="medium">
                        {t('admin:networks.duplicate.progressTitle')}
                      </Text>
                      <Text fontSize="sm" color="fg.muted">
                        {pct}%
                      </Text>
                    </HStack>
                    <Box
                      h="8px"
                      bg="gray.200"
                      _dark={{ bg: 'gray.700' }}
                      borderRadius="full"
                      overflow="hidden"
                    >
                      <Box
                        h="100%"
                        w={`${pct}%`}
                        bg="brand.400"
                        transition="width 0.4s ease"
                      />
                    </Box>
                    {phase ? (
                      <Text fontSize="xs" color="fg.muted">
                        {t(`admin:networks.duplicate.phase.${phase}`, {
                          defaultValue: phase,
                        })}
                      </Text>
                    ) : null}
                  </VStack>
                ) : null}
              </VStack>
            </DialogBody>
            <DialogFooter gap={2}>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={jobRunning}
              >
                {t('admin:actions.cancel')}
              </Button>
              <Button
                type="submit"
                colorPalette="brand"
                disabled={jobRunning || !token}
                loading={jobRunning && !requestId}
              >
                {t('admin:networks.duplicate.submit')}
              </Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </DialogRoot>
  )
}
