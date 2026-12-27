import type { WeeklyVolume } from '@allez/api-client';
import { formatDay } from '@allez/core';

/**
 * The period as a climbing wall. Each column is a week: a hold for every session, a weight plate for every
 * workout, and an empty bolt hole for a week off.
 */
export function TrainingWall({ weeks }: { weeks: WeeklyVolume[] }) {
  const first = weeks[0];
  if (!first) return null;
  return (
    <figure>
      <ol className={`flex min-h-32 items-end ${weeks.length > 26 ? 'gap-0.5 sm:gap-1' : 'gap-1 sm:gap-2'}`}>
        {weeks.map((week, i) => (
          <li key={week.weekStart} title={describe(week)} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <span className="sr-only">{describe(week)}</span>
            {Array.from({ length: week.workouts }, (_, n) => (
              <PlateMark key={`w${n}`} />
            ))}
            {Array.from({ length: week.sessions }, (_, n) => (
              <HoldMark key={`s${n}`} shape={i * 2 + n} />
            ))}
            {week.workouts + week.sessions === 0 && (
              <span className="grid aspect-square w-full max-w-12 place-items-center">
                <span className="bg-line size-1/5 rounded-full" />
              </span>
            )}
          </li>
        ))}
      </ol>
      <div className="border-line text-muted mt-2 flex flex-wrap justify-between gap-x-8 gap-y-2 border-t-2 pt-3">
        <span>{formatDay(first.weekStart)}</span>
        <figcaption className="text-ink order-last flex w-full flex-wrap gap-x-6 gap-y-2 sm:order-none sm:w-auto">
          <Key mark={<HoldMark shape={0} />}>Climbing session</Key>
          <Key mark={<PlateMark />}>Workout</Key>
        </figcaption>
        <span>This week</span>
      </div>
    </figure>
  );
}

const Key = ({ mark, children }: { mark: React.ReactNode; children: string }) => (
  <span className="flex items-center gap-2">
    <span className="w-6">{mark}</span>
    {children}
  </span>
);

const SHAPES = [
  '62% 38% 46% 54% / 58% 50% 50% 42%',
  '40% 60% 58% 42% / 48% 62% 38% 52%',
  '52% 48% 34% 66% / 64% 40% 60% 36%',
  '36% 64% 50% 50% / 56% 44% 56% 44%',
  '56% 44% 64% 36% / 42% 56% 44% 58%',
];

const HoldMark = ({ shape }: { shape: number }) => (
  <span
    aria-hidden="true"
    className="bg-accent grid aspect-[6/5] w-full max-w-12 place-items-center"
    style={{ borderRadius: SHAPES[shape % SHAPES.length] }}
  >
    <span className="bg-brand aspect-square w-1/6 rounded-full" />
  </span>
);

const PlateMark = () => (
  <span aria-hidden="true" className="grid aspect-square w-full max-w-12 place-items-center rounded-full bg-white">
    <span className="border-brand grid size-3/4 place-items-center rounded-full border sm:border-2">
      <span className="bg-brand size-1/3 rounded-full" />
    </span>
  </span>
);

function describe({ weekStart, sessions, workouts }: WeeklyVolume) {
  const parts = [
    sessions && `${sessions} climbing ${sessions === 1 ? 'session' : 'sessions'}`,
    workouts && `${workouts} ${workouts === 1 ? 'workout' : 'workouts'}`,
  ].filter(Boolean);
  return `Week of ${formatDay(weekStart)}: ${parts.join(' and ') || 'nothing logged'}`;
}
