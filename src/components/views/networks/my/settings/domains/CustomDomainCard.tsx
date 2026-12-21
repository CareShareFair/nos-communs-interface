import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Input,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuClock, LuGlobe, LuLock, LuPlus, LuTrash2 } from 'react-icons/lu'

import { ClipboardIconButton, ClipboardRoot } from '@/components/ui/clipboard'

import { type ClaimedDomain, dnsRecordsFor } from './domainDnsRecords'

interface CustomDomainCardProps {
  domain: (ClaimedDomain & { id: string; errorReason?: string | null }) | null
  claiming: boolean
  onClaim: (host: string) => void
  onRemove: (id: string, host: string) => void
}

/**
 * The single optional customer-owned domain, one card per state — the design's rule is
 * "une option unique, pas une liste": the DNS configuration is visible only while it is
 * the owner's move, then folds away behind the green "Actif" row.
 */
export const CustomDomainCard = ({
  domain,
  claiming,
  onClaim,
  onRemove,
}: CustomDomainCardProps) => {
  const { t } = useTranslation()
  const [adding, setAdding] = useState(false)
  const [host, setHost] = useState('')

  if (!domain) {
    return (
      <Box
        borderWidth="1.5px"
        borderStyle="dashed"
        borderColor="border.emphasized"
        rounded="xl"
        p={6}
        textAlign="center"
      >
        <Flex justify="center" color="fg.muted" mb={3}>
          <LuGlobe size={28} />
        </Flex>
        <Text fontWeight="semibold">
          {t('networks.settings.domains.custom.emptyTitle')}
        </Text>
        <Text
          textStyle="sm"
          color="fg.muted"
          mt={1}
          mb={4}
          mx="auto"
          maxW="28rem"
        >
          {t('networks.settings.domains.custom.emptyHelp')}
        </Text>
        {adding ? (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (host.trim() !== '') {
                onClaim(host.trim())
              }
            }}
          >
            <HStack maxW="28rem" mx="auto">
              <Input
                autoFocus
                value={host}
                onChange={(event) => setHost(event.target.value)}
                placeholder={t('networks.settings.domains.custom.placeholder')}
                fontFamily="mono"
              />
              <Button
                type="submit"
                loading={claiming}
                disabled={host.trim() === ''}
              >
                {t('networks.settings.domains.custom.submit')}
              </Button>
              <Button variant="ghost" onClick={() => setAdding(false)}>
                {t('networks.settings.domains.custom.cancel')}
              </Button>
            </HStack>
          </form>
        ) : (
          <Button onClick={() => setAdding(true)}>
            <LuPlus />
            {t('networks.settings.domains.custom.add')}
          </Button>
        )}
      </Box>
    )
  }

  if (domain.status === 'Active') {
    return (
      <Flex
        align="center"
        gap={3}
        borderWidth="1px"
        borderColor="green.muted"
        bg="green.subtle"
        rounded="xl"
        px={4}
        py={3}
        wrap="wrap"
      >
        <Box color="green.fg">
          <LuGlobe size={20} />
        </Box>
        <Box flex="1" minW="12rem">
          <HStack>
            <Text fontFamily="mono" fontWeight="semibold">
              {domain.host}
            </Text>
            <Badge colorPalette="green" variant="subtle">
              {t('networks.settings.domains.statusLabel.Active')}
            </Badge>
          </HStack>
          <HStack mt={1} color="fg.muted">
            <LuLock size={12} />
            <Text textStyle="xs">
              {t('networks.settings.domains.custom.activeCert')}
            </Text>
          </HStack>
        </Box>
        <RemoveButton domain={domain} onRemove={onRemove} />
      </Flex>
    )
  }

  // PendingDns, DnsOk, Provisioning, Error: the walk-up states, DNS instructions unfolded.
  const failed = domain.status === 'Error'
  const records = dnsRecordsFor(domain)
  // Named states rather than "not PendingDns": the lifecycle allows PendingDns → Error
  // directly, and a domain whose ownership proof never appeared would otherwise show a red
  // header above a table claiming every record checks out.
  const recordsVerified =
    domain.status === 'DnsOk' ||
    domain.status === 'Provisioning' ||
    domain.status === 'Active'

  return (
    <Box
      borderWidth="1px"
      borderColor={failed ? 'red.muted' : 'orange.muted'}
      bg={failed ? 'red.subtle' : 'orange.subtle'}
      rounded="xl"
      overflow="hidden"
    >
      <Flex align="center" gap={3} px={4} py={3} wrap="wrap">
        <Box color={failed ? 'red.fg' : 'orange.fg'}>
          <LuClock size={20} />
        </Box>
        <Box flex="1" minW="12rem">
          <Text fontFamily="mono" fontWeight="semibold">
            {domain.host}
          </Text>
          <Text textStyle="xs" color="fg.muted">
            {t(`networks.settings.domains.status.${domain.status}`)}
            {failed && domain.errorReason ? ` — ${domain.errorReason}` : null}
          </Text>
        </Box>
        <Badge colorPalette={failed ? 'red' : 'orange'} variant="subtle">
          {t(`networks.settings.domains.statusLabel.${domain.status}`)}
        </Badge>
        <RemoveButton domain={domain} onRemove={onRemove} />
      </Flex>
      {records.length > 0 ? (
        <Box px={4} pb={4}>
          <Text textStyle="sm" fontWeight="medium" mb={2}>
            {t('networks.settings.domains.custom.recordsTitle')}
          </Text>
          <Table.Root size="sm" variant="outline" bg="bg.panel" rounded="lg">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader w="6rem">
                  {t('networks.settings.domains.records.type')}
                </Table.ColumnHeader>
                <Table.ColumnHeader>
                  {t('networks.settings.domains.records.name')}
                </Table.ColumnHeader>
                <Table.ColumnHeader>
                  {t('networks.settings.domains.records.value')}
                </Table.ColumnHeader>
                <Table.ColumnHeader w="5rem" />
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {records.map((record) => (
                <Table.Row key={record.name + record.type}>
                  <Table.Cell>
                    <Badge variant="outline">{record.type}</Badge>
                  </Table.Cell>
                  <Table.Cell fontFamily="mono" fontSize="xs">
                    {record.name}
                  </Table.Cell>
                  <Table.Cell>
                    <HStack>
                      <Text
                        fontFamily="mono"
                        fontSize="xs"
                        maxW="14rem"
                        truncate
                      >
                        {record.value}
                      </Text>
                      <ClipboardRoot value={record.value}>
                        <ClipboardIconButton size="2xs" />
                      </ClipboardRoot>
                    </HStack>
                  </Table.Cell>
                  <Table.Cell>
                    <Badge
                      colorPalette={recordsVerified ? 'green' : 'orange'}
                      variant="subtle"
                    >
                      {recordsVerified
                        ? t('networks.settings.domains.custom.recordOk')
                        : t('networks.settings.domains.custom.recordWaiting')}
                    </Badge>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
          <Flex mt={2} justify="space-between" wrap="wrap" gap={2}>
            <Text textStyle="xs" color="fg.muted">
              {t('networks.settings.domains.custom.verifying')}
            </Text>
            <Text textStyle="xs" color="fg.muted">
              {t('networks.settings.domains.custom.propagation')}
            </Text>
          </Flex>
        </Box>
      ) : null}
    </Box>
  )
}

const RemoveButton = ({
  domain,
  onRemove,
}: {
  domain: { id: string; host: string }
  onRemove: (id: string, host: string) => void
}) => {
  const { t } = useTranslation()

  return (
    <Button
      size="xs"
      variant="outline"
      colorPalette="red"
      onClick={() => onRemove(domain.id, domain.host)}
    >
      <LuTrash2 />
      {t('networks.settings.domains.custom.remove')}
    </Button>
  )
}
