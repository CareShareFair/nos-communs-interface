import { Chart, useChart } from '@chakra-ui/charts'
import { Box, Card, HStack, SimpleGrid, Stat, Text } from '@chakra-ui/react'
import React, { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Area, AreaChart } from 'recharts'

import {
  formatDuration,
  formatSuccessRate,
} from '@/utils/webhooks/webhookUtils'

import {
  type NetworkWebhookMetrics,
  type NetworkWebhookMetricsPoint,
} from './networkWebhookApi'

type SparkSeries = { name: string; color: string }
type SparkRow = Record<string, string | number>

/**
 * The tiny area chart under each stat — same recipe as the dashboards' sparklines, but
 * accepting several overlaid series (the success/failure card draws both).
 */
const MetricSparkline = ({
  rows,
  series,
}: {
  rows: SparkRow[]
  series: SparkSeries[]
}) => {
  const gradientId = useId().replace(/:/g, '')
  const chart = useChart({ data: rows, series })

  const flat = series.every((item) =>
    rows.every((row) => Number(row[item.name] ?? 0) === 0)
  )
  if (rows.length < 2 || flat) {
    return <Box h="10" />
  }

  return (
    <Chart.Root height="10" chart={chart}>
      <AreaChart
        data={chart.data}
        margin={{ top: 2, right: 0, bottom: 0, left: 0 }}
        responsive
      >
        <defs>
          {series.map((item, index) => (
            <Chart.Gradient
              key={item.name}
              id={`${gradientId}-${index}`}
              stops={[
                { offset: '0%', color: item.color, opacity: 0.35 },
                { offset: '100%', color: item.color, opacity: 0 },
              ]}
            />
          ))}
        </defs>
        {series.map((item, index) => (
          <Area
            key={item.name}
            type="monotone"
            dataKey={chart.key(item.name)}
            stroke={chart.color(item.color)}
            strokeWidth={1.5}
            fill={`url(#${gradientId}-${index})`}
            isAnimationActive={false}
            dot={false}
          />
        ))}
      </AreaChart>
    </Chart.Root>
  )
}

/**
 * The 24 h strip: deliveries, success rate (failures overlaid in red on the same
 * sparkline, with the failing count called out only when something failed), latency.
 */
export const NetworkWebhookMetricsStrip = ({
  metrics,
}: {
  metrics: NetworkWebhookMetrics
}) => {
  const { t, i18n } = useTranslation()
  const series: NetworkWebhookMetricsPoint[] = metrics.series ?? []

  const rows = (
    pick: Record<string, (point: NetworkWebhookMetricsPoint) => number | null>
  ): SparkRow[] =>
    series.map((point) => ({
      hour: point.hour,
      ...Object.fromEntries(
        Object.entries(pick).map(([name, fn]) => [name, fn(point) ?? 0])
      ),
    }))

  const items = [
    {
      key: 'deliveries',
      value: metrics.deliveries.toLocaleString(i18n.language),
      rows: rows({ deliveries: (point) => point.deliveries }),
      series: [{ name: 'deliveries', color: 'blue.solid' }],
    },
    {
      key: 'successRate',
      value: formatSuccessRate(metrics.successRate, i18n.language),
      valueColor:
        metrics.successRate !== null && metrics.successRate < 90
          ? 'red.fg'
          : metrics.successRate !== null
            ? 'green.fg'
            : undefined,
      // Both outcomes on one chart: green successes with the red failures overlaid.
      rows: rows({
        succeeded: (point) => point.succeeded,
        failed: (point) => point.failed,
      }),
      series: [
        { name: 'succeeded', color: 'green.solid' },
        { name: 'failed', color: 'red.solid' },
      ],
      secondary:
        metrics.failed > 0 ? (
          <Text fontSize="xs" color="fg.muted">
            <Text as="span" color="red.fg" fontWeight="bold">
              {metrics.failed.toLocaleString(i18n.language)}
            </Text>{' '}
            {t('networks.edit.webhooks.metrics.failedSuffix')}
          </Text>
        ) : undefined,
    },
    {
      key: 'avgLatency',
      value: formatDuration(metrics.avgLatencyMs, i18n.language),
      // Running average: drop the leading hours before the first attempt (null) so the
      // curve starts where the data does instead of jumping up from a fake zero.
      rows: rows({ latency: (point) => point.avgLatencyMs }).filter(
        (_, index) => series[index]?.avgLatencyMs !== null
      ),
      series: [{ name: 'latency', color: 'purple.solid' }],
    },
  ] as const

  return (
    <SimpleGrid columns={{ base: 1, sm: 3 }} gap={4}>
      {items.map((item) => (
        <Card.Root key={item.key} size="sm" borderRadius="xl" overflow="hidden">
          <Card.Body px={4} pt={3.5} pb={0}>
            <Stat.Root gap={1}>
              <Stat.Label
                fontSize="xs"
                fontWeight="bold"
                textTransform="uppercase"
                letterSpacing="wider"
                color="fg.muted"
              >
                {t(`networks.edit.webhooks.metrics.${item.key}`)}
              </Stat.Label>
              <HStack align="baseline" gap={2}>
                <Stat.ValueText
                  fontSize="2xl"
                  fontWeight="bold"
                  color={'valueColor' in item ? item.valueColor : undefined}
                >
                  {item.value}
                </Stat.ValueText>
                {'secondary' in item ? item.secondary : null}
              </HStack>
            </Stat.Root>
            <Box mx={-4} mt={1}>
              <MetricSparkline rows={item.rows} series={[...item.series]} />
            </Box>
          </Card.Body>
        </Card.Root>
      ))}
    </SimpleGrid>
  )
}
