import { Input, Stack, Text } from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (name: string) => Promise<void>
  pending: boolean
}

/** "Nouveau modèle": a name, then straight into the editor on a draft seeded with the standard. */
export const CreateTemplateDialog = ({
  open,
  onOpenChange,
  onCreate,
  pending,
}: Props) => {
  const { t } = useTranslation()
  const [name, setName] = useState('')

  return (
    <DialogRoot
      open={open}
      onOpenChange={(event) => onOpenChange(event.open)}
      size="sm"
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('contracts.templates.create.title')}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <Stack gap={4}>
            <Text fontSize="sm" color="fg.muted">
              {t('contracts.templates.create.description')}
            </Text>
            <Field label={t('contracts.templates.create.nameLabel')} required>
              <Input
                value={name}
                autoFocus
                placeholder={t('contracts.templates.create.namePlaceholder')}
                onChange={(event) => setName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && name.trim() !== '') {
                    void onCreate(name.trim())
                  }
                }}
              />
            </Field>
          </Stack>
        </DialogBody>
        <DialogFooter>
          <DialogCloseTrigger asChild>
            <Button variant="ghost">{t('global:cancel')}</Button>
          </DialogCloseTrigger>
          <Button
            colorPalette="brand"
            disabled={name.trim() === ''}
            loading={pending}
            onClick={() => void onCreate(name.trim())}
          >
            {t('contracts.templates.create.submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
