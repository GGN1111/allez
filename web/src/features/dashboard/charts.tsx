import { type ReactNode, useState } from 'react';
import type { GradeSends, WeeklyVolume } from '@allez/api-client';
import { formatDay, formatGrade } from '@allez/core';
import {
  Bar,
  BarChart,
  CartesianGrid,
  type BarShapeProps,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button, Card } from '../../components/ui';

const AXIS = { fill: 'var(--muted)', fontSize: 13 };
const GAP = 2;

/** A chart with its figures as a table one click away, for screen readers and exact values. */
export function ChartCard({
  title,
  legend,
  columns,
  rows,
  children,
}: {
  title: string;
  legend?: ReactNode;
  columns: string[];
  rows: (string | number)[][];
  children: ReactNode;
}) {
  const [asTable, setAsTable] = useState(false);
  return (
    <Card>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg">{title}</h3>
          {!asTable && legend}
        </div>
        <Button variant="quiet" aria-pressed={asTable} onClick={() => setAsTable(!asTable)}>
          {asTable ? 'Show chart' : 'Show table'}
        </Button>
      </div>
      {asTable ? (
        <div className="max-h-96 overflow-auto">
          <table className="w-full text-left tabular-nums">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr className="border-ink border-b-2">
                {columns.map((column, i) => (
                  <th key={column} scope="col" className={`py-2 font-bold ${i ? 'text-right' : ''}`}>
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row[0]} className="border-line border-b last:border-0">
                  {row.map((cell, i) => (
                    <td key={columns[i]} className={`py-2 ${i ? 'text-right' : ''}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </Card>
  );
}

interface TooltipEntry {
  dataKey?: unknown;
  name?: unknown;
  value?: unknown;
  color?: string;
}

function ChartTooltip({
  active,
  payload,
  label,
  formatLabel,
}: {
  active?: boolean;
  payload?: readonly TooltipEntry[];
  label?: string | number;
  formatLabel: (label: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="border-ink bg-surface border-2 px-3 py-2">
      <p className="text-muted text-sm">{formatLabel(String(label))}</p>
      {payload.map((entry) => (
        <p key={String(entry.dataKey)} className="flex items-center gap-2">
          <span className="h-0.5 w-3" style={{ background: entry.color }} />
          <strong>{Number(entry.value).toLocaleString()}</strong>
          <span className="text-muted text-sm">{String(entry.name)}</span>
        </p>
      ))}
    </div>
  );
}

const LegendKey = ({ color, label }: { color: string; label: string }) => (
  <span className="text-muted inline-flex items-center gap-2 text-sm">
    <span className="size-3" style={{ background: color }} />
    {label}
  </span>
);

/** Fills missing grades, so a gap in the pyramid shows as a gap. Hardest first. */
export function completePyramid(sends: GradeSends[]) {
  if (sends.length === 0) return [];
  const byGrade = new Map(sends.map((s) => [s.grade, s]));
  const grades = [...byGrade.keys()];
  const [min, max] = [Math.min(...grades), Math.max(...grades)];
  return Array.from({ length: max - min + 1 }, (_, i) => {
    const { flashes = 0, redpoints = 0 } = byGrade.get(max - i) ?? {};
    return { grade: formatGrade(max - i), flashes, redpoints, total: flashes + redpoints };
  });
}

type PyramidRow = ReturnType<typeof completePyramid>[number];

/** Rounds only the outer end of a stacked bar, and leaves a gap of background between its parts. */
function PyramidBar({ x, y, width, height, fill, isLast }: BarShapeProps & { isLast: boolean }) {
  const size = Number(width);
  if (!size) return null;
  return (
    <path d={horizontalBar(Number(x), Number(y), isLast ? size : size - GAP, Number(height), isLast)} fill={fill} />
  );
}

const flashShape = (props: BarShapeProps) => (
  <PyramidBar {...props} isLast={(props.payload as PyramidRow).redpoints === 0} />
);
const redpointShape = (props: BarShapeProps) => <PyramidBar {...props} isLast />;

function horizontalBar(x: number, y: number, width: number, height: number, rounded: boolean) {
  const r = rounded ? Math.min(4, width) : 0;
  return `M${x},${y}h${width - r}q${r},0 ${r},${r}v${height - 2 * r}q0,${r} ${-r},${r}h${r - width}z`;
}

export function GradePyramid({ sends }: { sends: GradeSends[] }) {
  const data = completePyramid(sends);
  return (
    <ChartCard
      title="Sends by grade"
      legend={
        <div className="mt-1 flex gap-4">
          <LegendKey color="var(--flash)" label="Flash" />
          <LegendKey color="var(--redpoint)" label="Redpoint" />
        </div>
      }
      columns={['Grade', 'Flash', 'Redpoint', 'Total']}
      rows={data.map((d) => [d.grade, d.flashes, d.redpoints, d.total])}
    >
      <ResponsiveContainer width="100%" height={data.length * 32 + 8}>
        <BarChart data={data} layout="vertical" barSize={22} margin={{ top: 0, right: 40, bottom: 0, left: 0 }}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="grade"
            width={44}
            tick={AXIS}
            axisLine={false}
            tickLine={false}
            interval={0}
          />
          <Tooltip cursor={{ fill: 'var(--line)', opacity: 0.5 }} content={<ChartTooltip formatLabel={(l) => l} />} />
          <Bar
            dataKey="flashes"
            name="Flash"
            stackId="sends"
            fill="var(--flash)"
            shape={flashShape}
            isAnimationActive={false}
          />
          <Bar
            dataKey="redpoints"
            name="Redpoint"
            stackId="sends"
            fill="var(--redpoint)"
            shape={redpointShape}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="total"
              position="right"
              fill="var(--ink)"
              fontWeight={700}
              formatter={(v) => (v ? v : '')}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/** One measure per chart: attempts and kilograms have no common scale. */
export function WeeklyChart({
  title,
  unit,
  weeks,
  measure,
}: {
  title: string;
  unit: string;
  weeks: WeeklyVolume[];
  measure: 'climbs' | 'volumeKg';
}) {
  return (
    <ChartCard
      title={title}
      columns={['Week of', unit]}
      rows={weeks.map((w) => [formatDay(w.weekStart), w[measure].toLocaleString()])}
    >
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={weeks} maxBarSize={24} barCategoryGap={GAP} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis
            dataKey="weekStart"
            tickFormatter={formatDay}
            tick={AXIS}
            axisLine={{ stroke: 'var(--line)' }}
            tickLine={false}
            minTickGap={24}
          />
          <YAxis
            width={48}
            tick={AXIS}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
            tickFormatter={(v: number) => (v >= 10_000 ? `${v / 1000}K` : v.toLocaleString())}
          />
          <Tooltip
            cursor={{ fill: 'var(--line)', opacity: 0.5 }}
            content={<ChartTooltip formatLabel={(l) => `Week of ${formatDay(l)}`} />}
          />
          <Bar dataKey={measure} name={unit} fill="var(--bar)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
