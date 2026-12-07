import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatDate } from '../../utils/date.js'
import { formatNumber } from '../../utils/validation.js'

export default function WeightChart({
  history,
  data,
  metricLabel = 'Peso',
  unit = 'kg',
  ariaLabel = 'Gráfico interativo de evolução.',
}) {
  const series = data ?? (history || []).map((item) => ({ date: item.date, value: item.weightKg }))

  return (
    <div className="h-60" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={series} margin={{ right: 12, left: 0, top: 8, bottom: 4 }}>
          <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 5" />
          <XAxis
            dataKey="date"
            tickFormatter={(value) => formatDate(value).slice(0, 5)}
            tick={{ fill: 'var(--color-muted)', fontSize: 11 }}
            minTickGap={16}
          />
          <YAxis
            width={38}
            domain={['auto', 'auto']}
            tick={{ fill: 'var(--color-muted)', fontSize: 11 }}
          />
          <Tooltip
            labelFormatter={formatDate}
            formatter={(value) => [`${formatNumber(value)} ${unit}`, metricLabel]}
            contentStyle={{
              backgroundColor: 'var(--color-surface)',
              borderColor: 'var(--color-primary)',
              borderRadius: 'var(--radius-control)',
              color: 'var(--color-text)',
            }}
          />
          <Line
            dataKey="value"
            stroke="var(--color-primary)"
            strokeWidth={2.5}
            dot={{ fill: 'var(--color-primary)', r: 3.5, strokeWidth: 0 }}
            activeDot={{ fill: 'var(--color-primary-hover)', r: 6, stroke: 'var(--color-bg)', strokeWidth: 2 }}
            type="monotone"
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
