import { useGetGradePyramid, useGetSendRate, useGetStreaks, useGetVolume, type WeeklyVolume } from '@allez/api-client';
import { formatGrade, formatPercent, today, weeksAgo } from '@allez/core';
import { keepPreviousData } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { useUser } from '../../auth/session';
import { ButtonLink, COLUMN, Empty, QueryView } from '../../components/ui';
import { GradePyramid, WeeklyChart } from './charts';
import { TrainingWall } from './TrainingWall';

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
  const overall = rate.data?.overall;

  return (
    <main>
      <div className="band">
        <div className={`${COLUMN} py-8`}>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
            <div>
              <h1 className="text-3xl sm:text-4xl">{greeting(streaks.data?.currentWeeks, user.displayName)}</h1>
              <p className="text-muted mt-2 text-lg">
                {!streaks.data
                  ? 'Your training so far.'
                  : streaks.data.longestWeeks > 0
                    ? `Your longest streak is ${plural(streaks.data.longestWeeks, 'week')}.`
                    : 'Log a climb or a workout each week to build a streak.'}
              </p>
            </div>
            <fieldset className="-mx-4 flex flex-wrap sm:mx-0">
              <legend className="sr-only">Period</legend>
              {RANGES.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={value === weeks}
                  onClick={() => setSearch({ weeks: String(value) }, { replace: true })}
                  className={`min-h-11 px-4 font-bold ${value === weeks ? 'tape text-on-accent hover:text-on-press' : 'decoration-2 underline-offset-4 hover:underline'}`}
                >
                  {label}
                </button>
              ))}
            </fieldset>
          </div>
          <QueryView query={volume}>{(data) => <TrainingWall weeks={data} />}</QueryView>
        </div>
      </div>

      <div className={`${COLUMN} grid gap-12 py-12`}>
        <Area
          title="Climbing"
          figures={[
            ['Hardest send', pyramid.data && (pyramid.data[0] ? formatGrade(pyramid.data[0].grade) : 'None')],
            ['Sends', overall?.sends.toLocaleString()],
            ['Send rate', overall && formatPercent(overall.sendShare)],
            ['Flash rate', overall && formatPercent(overall.flashShare)],
          ]}
        >
          <QueryView query={pyramid}>
            {(sends) =>
              sends.length > 0 ? (
                <GradePyramid sends={sends} />
              ) : (
                <Empty>
                  <p>No sends in this period yet. Log a session to see them here by grade.</p>
                  <ButtonLink to="/sessions?new=1">Log a session</ButtonLink>
                </Empty>
              )
            }
          </QueryView>
          <QueryView query={volume}>
            {(data) => <WeeklyChart title="Climbs per week" unit="Climbs" weeks={data} measure="climbs" />}
          </QueryView>
        </Area>

        <Area
          title="Strength"
          figures={[
            ['Weight lifted', volume.data && `${total(volume.data, 'volumeKg')} kg`],
            ['Workouts', volume.data && total(volume.data, 'workouts')],
            ['Sets', volume.data && total(volume.data, 'sets')],
          ]}
        >
          <QueryView query={volume}>
            {(data) =>
              data.some((w) => w.workouts > 0) ? (
                <WeeklyChart title="Weight lifted per week" unit="Kilograms" weeks={data} measure="volumeKg" />
              ) : (
                <Empty>
                  <p>No workouts in this period yet. Pull-ups, hangboard and core all count.</p>
                  <ButtonLink to="/workouts">Log a workout</ButtonLink>
                </Empty>
              )
            }
          </QueryView>
        </Area>
      </div>
    </main>
  );
}

/** One half of the training: its figures on the left, its charts on the right. */
function Area({
  title,
  figures,
  children,
}: {
  title: string;
  figures: [label: string, value: string | undefined][];
  children: ReactNode;
}) {
  return (
    <section className="grid items-start gap-6 lg:grid-cols-[16rem_1fr]">
      <div>
        <h2 className="mb-4 text-2xl">{title}</h2>
        <dl className="border-ink divide-line divide-y-2 border-y-2">
          {figures.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4 py-3">
              <dt>{label}</dt>
              <dd className="font-display text-xl whitespace-nowrap">{value ?? '…'}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="grid min-w-0 gap-6">{children}</div>
    </section>
  );
}

const total = (weeks: WeeklyVolume[], measure: 'volumeKg' | 'workouts' | 'sets') =>
  Math.round(weeks.reduce((sum, week) => sum + week[measure], 0)).toLocaleString();

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function greeting(currentWeeks: number | undefined, name: string) {
  if (currentWeeks === undefined) return `Hi, ${name}`; // still loading
  return currentWeeks > 0 ? `${plural(currentWeeks, 'week')} in a row, ${name}` : `Ready to train, ${name}?`;
}
