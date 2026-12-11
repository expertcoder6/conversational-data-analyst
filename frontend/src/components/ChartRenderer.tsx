import type { RefObject } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChartSpec } from '../types/api';

interface ChartRendererProps {
  chart: ChartSpec;
  chartContainerRef?: RefObject<HTMLDivElement>;
}

export function ChartRenderer({ chart, chartContainerRef }: ChartRendererProps) {
  if (!chart || chart.data.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
        No chart data available for this query.
      </div>
    );
  }

  if (chart.type !== 'bar' && chart.type !== 'line') {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Unsupported chart type ({String(chart.type)}). Refer to the data table and summary below.
      </div>
    );
  }

  return (
    <div
      ref={chartContainerRef}
      className="rounded-lg border border-slate-200 bg-white p-4"
      data-testid={`chart-${chart.type}`}
    >
      <h4 className="mb-3 text-sm font-semibold text-slate-800">{chart.title}</h4>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chart.type === 'line' ? (
            <LineChart data={chart.data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey={chart.xKey}
                tick={{ fontSize: 12, fill: '#475569' }}
                stroke="#cbd5e1"
              />
              <YAxis tick={{ fontSize: 12, fill: '#475569' }} stroke="#cbd5e1" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e2e8f0',
                  borderRadius: '0.5rem',
                  fontSize: '0.75rem',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
              {chart.series.map((s) => (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  strokeWidth={2.5}
                  dot={{ r: 3.5 }}
                  activeDot={{ r: 5 }}
                />
              ))}
            </LineChart>
          ) : (
            <BarChart data={chart.data} margin={{ top: 8, right: 16, left: 0, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey={chart.xKey}
                tick={{ fontSize: 11, fill: '#475569' }}
                stroke="#cbd5e1"
                interval={0}
                angle={chart.data.length > 4 ? -12 : 0}
                textAnchor={chart.data.length > 4 ? 'end' : 'middle'}
                height={chart.data.length > 4 ? 50 : 30}
              />
              <YAxis tick={{ fontSize: 12, fill: '#475569' }} stroke="#cbd5e1" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e2e8f0',
                  borderRadius: '0.5rem',
                  fontSize: '0.75rem',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
              {chart.series.map((s) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.label}
                  fill={s.color}
                  radius={[4, 4, 0, 0]}
                />
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
