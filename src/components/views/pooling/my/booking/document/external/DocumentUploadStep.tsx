import {
  Fieldset,
  Flex,
  Heading,
  HStack,
  Icon,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuFile } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Field } from '@/components/ui/field'
import { FileUploadDropzone, FileUploadRoot } from '@/components/ui/file-upload'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import type { BookingContract__DocumentFragment } from '@/graphql/api/generated'

import { defaultSignatoryId, type Signatory } from './uploadDialogUtils'
import { useUploadBookingDocument } from './useUploadBookingDocument'

/** Same rules as the API (OfficeDocumentUploadRules): PDF or Word, 10 MB at most. */
const ACCEPT = {
  'application/pdf': ['.pdf'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [
    '.docx',
  ],
}
const MAX_FILE_SIZE = 10_000_000

const KEY = 'pooling.booking.externalDocument.dialog.upload'

type Props = {
  bookingIri: string
  /** What the document calls itself ("Convention", "Contrat"…). */
  term: string
  /** Nobody signs (report mode): no signatory, no paper signature to declare. */
  reportMode: boolean
  /** The community's signatories who may still sign, first configured first. */
  signatories: Signatory[]
  /** The file is kept so the zones step renders it without downloading it back. */
  onUploaded: (contract: BookingContract__DocumentFragment, file: File) => void
  onLater: () => void
}

/** Drop the community's file, say who signs for it and who already signed on paper. */
export const DocumentUploadStep = ({
  bookingIri,
  term,
  reportMode,
  signatories,
  onUploaded,
  onLater,
}: Props) => {
  const { t } = useTranslation()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const { upload, uploading } = useUploadBookingDocument(bookingIri)
  const [file, setFile] = useState<File | null>(null)
  const [signatory, setSignatory] = useState(() =>
    defaultSignatoryId(signatories)
  )
  // Only an explicit choice is sent: otherwise the API applies its own default, which also
  // knows about members who left or lost their role since this list was loaded.
  const [signatoryChosen, setSignatoryChosen] = useState(false)
  const [ownerAlreadySigned, setOwnerAlreadySigned] = useState(false)
  const [borrowerAlreadySigned, setBorrowerAlreadySigned] = useState(false)

  useEffect(() => titleRef.current?.focus(), [])

  const submit = async () => {
    if (!file) return
    const contract = await upload({
      file,
      // The API ignores both in report mode; sending them would only mislead the reader.
      ownerAlreadySigned: !reportMode && ownerAlreadySigned,
      borrowerAlreadySigned: !reportMode && borrowerAlreadySigned,
      ownerSignatory: !reportMode && signatoryChosen ? signatory : null,
    })
    if (contract) onUploaded(contract, file)
  }

  return (
    <Stack gap={5} maxW="2xl" mx="auto" w="full">
      <Stack gap={1}>
        <Heading ref={titleRef} tabIndex={-1} size="md" outline="none">
          {t(`${KEY}.title`, { term })}
        </Heading>
        <Text fontSize="sm" color="fg.muted">
          {t(reportMode ? `${KEY}.reportHint` : `${KEY}.hint`)}
        </Text>
      </Stack>

      <FileUploadRoot
        accept={ACCEPT}
        maxFiles={1}
        maxFileSize={MAX_FILE_SIZE}
        disabled={uploading}
        onFileAccept={({ files }) => setFile(files[0] ?? null)}
        onFileReject={({ files }) => {
          if (files.length === 0) return
          setFile(null)
          toast.error(t('toasts:pooling.booking.externalDocument.fileRejected'))
        }}
      >
        <FileUploadDropzone
          w="full"
          label={t(`${KEY}.dropzone`)}
          description={t(`${KEY}.formats`)}
        />
      </FileUploadRoot>
      {file ? (
        <HStack gap={2} fontSize="sm" minW={0}>
          <Icon color="fg.muted">
            <LuFile />
          </Icon>
          <Text truncate>{t(`${KEY}.selected`, { name: file.name })}</Text>
        </HStack>
      ) : null}

      {!reportMode && signatories.length > 1 ? (
        <Field
          label={t(`${KEY}.signatory`)}
          helperText={t(`${KEY}.signatoryHint`)}
        >
          <NativeSelectRoot disabled={uploading}>
            <NativeSelectField
              value={signatory ?? ''}
              onChange={(event) => {
                setSignatory(event.currentTarget.value)
                setSignatoryChosen(true)
              }}
              items={signatories.map(({ id, displayName }) => ({
                value: id,
                label: displayName,
              }))}
            />
          </NativeSelectRoot>
        </Field>
      ) : null}

      {!reportMode ? (
        <Fieldset.Root disabled={uploading}>
          <Fieldset.Legend fontSize="sm">
            {t(`${KEY}.alreadySigned.legend`)}
          </Fieldset.Legend>
          <Stack gap={2} mt={2}>
            <Checkbox
              checked={ownerAlreadySigned}
              onCheckedChange={({ checked }) =>
                setOwnerAlreadySigned(checked === true)
              }
            >
              {t(`${KEY}.alreadySigned.owner`)}
            </Checkbox>
            <Checkbox
              checked={borrowerAlreadySigned}
              onCheckedChange={({ checked }) =>
                setBorrowerAlreadySigned(checked === true)
              }
            >
              {t(`${KEY}.alreadySigned.borrower`)}
            </Checkbox>
          </Stack>
          {ownerAlreadySigned && borrowerAlreadySigned ? (
            <Fieldset.HelperText>
              {t(`${KEY}.alreadySigned.both`)}
            </Fieldset.HelperText>
          ) : null}
        </Fieldset.Root>
      ) : null}

      <Flex justify="flex-end" gap={2} wrap="wrap">
        <Button variant="ghost" onClick={onLater} disabled={uploading}>
          {t(`${KEY}.later`)}
        </Button>
        <Button
          colorPalette="brand"
          onClick={() => void submit()}
          disabled={!file}
          loading={uploading}
        >
          {t(`${KEY}.submit`)}
        </Button>
      </Flex>
    </Stack>
  )
}
