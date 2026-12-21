import { useMutation } from '@apollo/client/react'
import {
  Button,
  Card,
  Container,
  Input,
  Stack,
  Textarea,
} from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuMegaphone } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { Meta } from '@/components/atoms/Meta/Meta'
import { AdminPageHeader } from '@/components/molecules/Admin/Header'
import { Field } from '@/components/ui/field'
import { FormSection } from '@/components/ui/form-section'
import {
  SendAnnouncementNotificationDocument,
  SendAnnouncementNotificationMutation,
  SendAnnouncementNotificationMutationVariables,
} from '@/graphql/api/generated'

export function AdminAnnouncementsView() {
  const { t } = useTranslation()
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')

  const [sendAnnouncement, { loading }] = useMutation<
    SendAnnouncementNotificationMutation,
    SendAnnouncementNotificationMutationVariables
  >(SendAnnouncementNotificationDocument)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const tTitle = title.trim()
    const tMessage = message.trim()
    if (!tTitle || !tMessage) {
      toast.error(t('admin:announcements.validation.required'))
      return
    }
    try {
      await sendAnnouncement({
        variables: { title: tTitle, message: tMessage },
      })
      toast.success(t('admin:announcements.success'))
      setTitle('')
      setMessage('')
    } catch (err) {
      toast.error((err as Error)?.message ?? t('admin:announcements.error'))
    }
  }

  return (
    <>
      <Meta title={t('admin:announcements.title')} />

      <AdminPageHeader
        title={t('admin:announcements.title')}
        subtitle={t('admin:announcements.subtitle')}
        badge={{
          text: t('admin:announcements.badge'),
          colorPalette: 'purple',
        }}
      />

      <Container maxW="full" py="8">
        <Card.Root maxW="2xl">
          <Card.Body>
            <form onSubmit={handleSubmit}>
              <Stack gap="6">
                <FormSection
                  title={t('admin:announcements.form.title')}
                  description={t('admin:announcements.form.titleDescription')}
                >
                  <Field label={t('admin:announcements.fields.title')}>
                    <Input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={t(
                        'admin:announcements.fields.titlePlaceholder'
                      )}
                      maxLength={200}
                    />
                  </Field>
                </FormSection>

                <FormSection
                  title={t('admin:announcements.form.message')}
                  description={t('admin:announcements.form.messageDescription')}
                >
                  <Field label={t('admin:announcements.fields.message')}>
                    <Textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={t(
                        'admin:announcements.fields.messagePlaceholder'
                      )}
                      rows={5}
                      maxLength={2000}
                    />
                  </Field>
                </FormSection>

                <Stack direction="row" justify="flex-end">
                  <Button type="submit" colorPalette="purple" loading={loading}>
                    <LuMegaphone /> {t('admin:announcements.send')}
                  </Button>
                </Stack>
              </Stack>
            </form>
          </Card.Body>
        </Card.Root>
      </Container>
    </>
  )
}
