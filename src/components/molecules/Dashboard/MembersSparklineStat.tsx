import { Chart, useChart } from '@chakra-ui/charts'
import { Box, Text } from '@chakra-ui/react'
import { Fragment, useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Area, AreaChart, Tooltip } from 'recharts'

type TimelinePoint = {
  date: string
  value: number
}

type MembersSparklineStatProps = {
  timelineJson?: string | null
  color?: string
}

export const MembersSparklineStat = ({
  timelineJson,
  color = 'blue.solid',
}: MembersSparklineStatProps) => {
  const { i18n } = useTranslation()
  const gradientId = useId().replace(/:/g, '')
  const data = useMemo<TimelinePoint[]>(() => {
    if (!timelineJson) return []
    try {
      const parsed = JSON.parse(timelineJson)
      if (!Array.isArray(parsed)) return []
      return parsed
        .map((item) => ({
          date: String(item?.date ?? ''),
          value: Number(item?.value ?? 0),
        }))
        .filter((item) => item.date !== '' && Number.isFinite(item.value))
    } catch {
      return []
    }
  }, [timelineJson])

  const seriesData = useMemo(() => {
    if (data.length <= 2) {
      return data.map((item) => ({ date: item.date, value: item.value }))
    }
    const reduced: Array<{ date: string; value: number }> = [
      { date: data[0].date, value: data[0].value },
    ]
    for (let i = 1; i < data.length - 1; i += 1) {
      const prev = data[i - 1]
      const current = data[i]
      const next = data[i + 1]
      if (current.value !== prev.value || current.value !== next.value) {
        reduced.push({ date: current.date, value: current.value })
      }
    }
    reduced.push({
      date: data[data.length - 1].date,
      value: data[data.length - 1].value,
    })
    return reduced
  }, [data])

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language || 'fr', {
        dateStyle: 'medium',
        timeZone: 'UTC',
      }),
    [i18n.language]
  )
  const numberFormatter = useMemo(
    () => new Intl.NumberFormat(i18n.language || 'fr'),
    [i18n.language]
  )

  const chart = useChart({
    data: seriesData,
    series: [{ name: 'value', color, label: 'Members' }],
  })

  if (seriesData.length < 2) {
    return null
  }

  return (
    <Chart.Root height="14" chart={chart}>
      <AreaChart
        data={chart.data}
        margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
        responsive
      >
        <defs>
          <Chart.Gradient
            id={gradientId}
            stops={[
              { offset: '0%', color, opacity: 0.24 },
              { offset: '100%', color, opacity: 0.02 },
            ]}
          />
        </defs>
        {chart.series.map((item) => (
          <Fragment key={item.name}>
            <Area
              isAnimationActive={false}
              dataKey={chart.key(item.name)}
              fill={`url(#${gradientId})`}
              stroke={chart.color(item.color)}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              type="natural"
            />
          </Fragment>
        ))}
        <Tooltip
          animationDuration={100}
          cursor={false}
          content={({ active, payload }) => {
            if (!active || !payload || payload.length === 0) {
              return null
            }
            const point = payload[0]?.payload as {
              date?: string
              value?: number
            }
            const rawDate = point?.date ?? ''
            const [yearRaw, monthRaw, dayRaw] = rawDate.split('-')
            const year = Number(yearRaw)
            const month = Number(monthRaw)
            const day = Number(dayRaw)
            const date =
              Number.isFinite(year) &&
              Number.isFinite(month) &&
              Number.isFinite(day)
                ? new Date(Date.UTC(year, month - 1, day))
                : null
            return (
              <Box
                bg="bg.panel"
                borderWidth="1px"
                borderColor="border.muted"
                borderRadius="md"
                px="2"
                py="1"
                shadow="sm"
              >
                <Text fontSize="xs" color="fg.muted">
                  {date ? dateFormatter.format(date) : rawDate}
                </Text>
                <Text fontSize="xs" fontWeight="semibold">
                  {numberFormatter.format(Number(point?.value ?? 0))}
                </Text>
              </Box>
            )
          }}
        />
      </AreaChart>
    </Chart.Root>
  )
}
