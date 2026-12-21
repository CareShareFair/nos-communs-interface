import { Box, Container, Flex, Heading, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FaBox, FaEnvelope, FaPen } from 'react-icons/fa'

import { Button } from '@/components/ui/button'
import { CloseButton } from '@/components/ui/close-button'
import { useTracking } from '@/hooks/useTracking'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link, useSearchParams } from '@/routing'

/** Query parameter the creation wizard adds when it lands on the new community. */
export const COMMUNITY_CREATED_PARAM = 'created'

type Props = {
  slug: string
  /** Only the people who manage the community can act on these steps. */
  canManage: boolean
  onInvite: () => void
  onAddMaterial: () => void
}

/**
 * Shown once on the community page right after it was created: every creation flow lands
 * here, so the next steps are the same wherever the wizard was opened from.
 */
export const CommunityCreatedNextSteps = ({
  slug,
  canManage,
  onInvite,
  onAddMaterial,
}: Props) => {
  const { t } = useTranslation()
  const { captureEvent } = useTracking()
  const [searchParams, setSearchParams] = useSearchParams()

  if (!canManage || searchParams.get(COMMUNITY_CREATED_PARAM) !== '1') {
    return null
  }

  const dismiss = () => {
    const next = new URLSearchParams(searchParams)
    next.delete(COMMUNITY_CREATED_PARAM)
    setSearchParams(next, { replace: true })
  }

  const track = (action: 'invite' | 'add_material' | 'complete' | 'dismiss') =>
    captureEvent('community_creation_next_step_clicked', { action })

  return (
    <Container maxW="6xl" mb="8">
      <Box
        borderWidth="1px"
        borderColor="brand.200"
        bg="brand.50"
        _dark={{ bg: 'brand.950', borderColor: 'brand.800' }}
        borderRadius="xl"
        p={{ base: 4, md: 6 }}
        position="relative"
        role="region"
        aria-labelledby="community-created-next-steps"
      >
        <CloseButton
          size="sm"
          position="absolute"
          top="2"
          insetEnd="2"
          aria-label={t('communities.show.created.nextSteps.dismiss')}
          onClick={() => {
            track('dismiss')
            dismiss()
          }}
        />
        <Stack gap="4">
          <Stack gap="1" pe="8">
            <Heading as="h2" size="md" id="community-created-next-steps">
              {t('communities.show.created.nextSteps.title')}
            </Heading>
            <Text color="fg.muted">
              {t('communities.show.created.nextSteps.description')}
            </Text>
          </Stack>
          <Flex gap="3" wrap="wrap">
            <Button
              colorPalette="brand"
              onClick={() => {
                track('invite')
                onInvite()
              }}
            >
              <FaEnvelope />
              {t('communities.show.created.nextSteps.invite')}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                track('add_material')
                onAddMaterial()
              }}
            >
              <FaBox />
              {t('communities.show.created.nextSteps.addMaterial')}
            </Button>
            <Button variant="outline" asChild>
              <Link
                to={generatePath(CommunitiesRoutes.Edit, { slug })}
                onClick={() => track('complete')}
              >
                <FaPen />
                {t('communities.show.created.nextSteps.complete')}
              </Link>
            </Button>
          </Flex>
        </Stack>
      </Box>
    </Container>
  )
}
