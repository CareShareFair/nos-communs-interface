import { Alert, Box, Button, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

/**
 * Tells an owner that some of their accessories are not reaching the people they offer this
 * material to, and why.
 *
 * An accessory points at a second piece of equipment, and the two do not always travel together:
 * the linked one can belong to a community this material's audience does not include. When that
 * happens the accessory is dropped rather than rendered for those readers — right for them, and
 * invisible to the owner, who sees their own equipment normally and has no way to tell that
 * nobody else does.
 *
 * That last part is why the count is not "what is hidden from you". An owner sees their own
 * accessories — the page would otherwise hide from them the very thing they set up — so a
 * viewer-relative number is zero for exactly the person this banner is written for. The API
 * compares reach against reach instead: the networks this material is offered to, minus the ones
 * its accessory is offered to.
 *
 * Deliberately without naming what is hidden: saying *which* material falls short would hand over
 * the thing the scope is keeping. That something is not getting through, and the button to the
 * screen where sharing is set, is what an owner needs to act.
 */
export const HiddenAccessoriesOwnerBanner = ({
  count,
  communitySlug,
  materialSlug,
}: {
  count: number
  communitySlug?: string
  materialSlug: string
}) => {
  const { t } = useTranslation()

  if (count < 1) {
    return null
  }

  return (
    <Alert.Root status="warning" mt={4} rounded="lg">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>
          {t('pooling.material.show.hiddenAccessories.title', { count })}
        </Alert.Title>
        <Alert.Description>
          <Text textStyle="sm">
            {t('pooling.material.show.hiddenAccessories.description', {
              count,
            })}
          </Text>

          {/* The edit screen lives under a community; without one there is nowhere to send
              them, and a button leading nowhere is worse than none. */}
          {communitySlug ? (
            <Box mt={3}>
              <Button size="sm" variant="outline" asChild>
                <Link
                  to={generatePath(CommunitiesRoutes.MaterialEditStep, {
                    communitySlug,
                    materialSlug,
                    step: 'conditions',
                  })}
                >
                  {t('pooling.material.show.hiddenAccessories.action')}
                </Link>
              </Button>
            </Box>
          ) : null}
        </Alert.Description>
      </Alert.Content>
    </Alert.Root>
  )
}
