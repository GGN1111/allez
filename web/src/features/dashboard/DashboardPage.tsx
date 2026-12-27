import { useGetGradePyramid, useGetSendRate, useGetStreaks, useGetVolume } from '@allez/api-client';
import { keepPreviousData } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { useUser } from '../../auth/session';
import { ButtonLink, Card, Empty, QueryView } from '../../components/ui';
import { formatGrade, formatPercent } from '../../lib/climbing';
import { today, weeksAgo } from '../../lib/dates';
import { GradePyramid, WeeklyChart } from './charts';

const RANGES = [
  [4, '4 weeks'],
  [12, '12 weeks'],
  [26, '6 months'],
  [52, '1 year'],
] as const;
const DEFAULT_WEEKS = 12;

export function DashboardPage() {
  const user = useUser();
  const [search, setSearch] = useSearchParams();
  const weeks = RANGES.find(([n]) => n === Number(search.get('weeks')))?.[0] ?? DEFAULT_WEEKS;

  // Whole weeks for every figure, so the charts and totals always describe the same period.
  const range = { from: weeksAgo(weeks), to: today() };
  const keep = { query: { placeholderData: keepPreviousData } };
  const pyramid = useGetGradePyramid(range, keep);
  const rate = useGetSendRate(range, keep);
  const volume = useGetVolume(range, keep);
  const streaks = useGetStreaks({ today: today() });

  const figures = [
    ['Sends', rate.data?.overall.sends.toLocaleString()],
    ['Send rate', rate.data && formatPercent(rate.data.overall.sendShare)],
    ['Flash rate', rate.data && formatPercent(rate.data.overall.flashShare)],
    ['Hardest send', pyramid.data && (pyramid.data[0] ? formatGrade(pyramid.data[0].grade) : '–')],
  ];

  return (
    <>
      <div className="bg-brand text-white">
        <div className="mx-auto max-w-6xl px-4 pt-8 pb-20 sm:px-6">
          <h1 className="mb-1 text-5xl">{greeting(streaks.data?.currentWeeks, user.displayName)}</h1>
          <p className="mb-6 text-lg">
            {streaks.data && streaks.data.longestWeeks > 0
              ? `Your longest streak is ${plural(streaks.data.longestWeeks, 'week')}.`
              : 'Log a session or workout each week to build a streak.'}
          </p>
          <fieldset className="flex flex-wrap gap-2">
            <legend className="sr-only">Period</legend>
            {RANGES.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={value === weeks}
                onClick={() => setSearch({ weeks: String(value) }, { replace: true })}
                className={`min-h-11 rounded-md border border-white px-4 font-semibold ${value === weeks ? 'text-[#2743c9] bg-white' : 'hover:bg-white/15'}`}
              >
                {label}
              </button>
            ))}
          </fieldset>
        </div>
      </div>

      <main className="mx-auto -mt-12 grid max-w-6xl gap-4 px-4 pb-10 sm:px-6">
        <Card className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {figures.map(([label, value]) => (
            <div key={label}>
              <p className="text-muted">{label}</p>
              <p className="text-4xl font-semibold">{value ?? '…'}</p>
            </div>
          ))}
        </Card>

        <QueryView query={pyramid}>
          {(sends) =>
            sends.length > 0 ? (
              <GradePyramid sends={sends} />
            ) : (
              <Empty>
                <p>No sends in this period yet. Once you log climbs, your grade pyramid appears here.</p>
                <ButtonLink to="/sessions?new=1">Log a session</ButtonLink>
              </Empty>
            )
          }
        </QueryView>

        <QueryView query={volume}>
          {(data) => (
            <div className="grid gap-4 lg:grid-cols-2">
              <WeeklyChart title="Climbs per week" unit="Climbs" weeks={data} measure="climbs" />
              <WeeklyChart title="Weight lifted per week" unit="Kilograms" weeks={data} measure="volumeKg" />
            </div>
          )}
        </QueryView>
      </main>
    </>
  );
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function greeting(currentWeeks: number | undefined, name: string) {
  return currentWeeks ? `${plural(currentWeeks, 'week')} in a row, ${name}` : `Ready to climb, ${name}?`;
}
