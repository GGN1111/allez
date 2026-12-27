import { formatGrade, holdColor, holdInk, holdShape, platesFor } from '@allez/core';

/** A grade inside a hold of its own colour. Without a colour it takes the ink colour. */
export function GradeTag({ grade, color }: { grade: number; color?: string | null }) {
  return (
    <span
      className={`font-display inline-flex h-11 w-15 shrink-0 items-center justify-center text-lg leading-none ${color ? '' : 'bg-ink text-surface'}`}
      style={{
        borderRadius: holdShape(grade)
          .map((r) => `${r}px`)
          .join(' '),
        ...(color && { background: holdColor(color), color: holdInk(color) }),
        // White holds would vanish on a white page, and black ones on a dark page.
        ...(color && { boxShadow: 'inset 0 0 0 2px var(--hold-edge)' }),
      }}
      title={color ? `${color} holds` : undefined}
    >
      {formatGrade(grade)}
      {color && <span className="sr-only">, {color} holds</span>}
    </span>
  );
}

/** A number of sets on a weight plate, the counterpart of a grade on a hold. */
export const SetTag = ({ count }: { count: number }) => (
  <span
    aria-hidden="true"
    className="bg-ink text-surface font-display grid size-11 shrink-0 place-items-center rounded-full leading-none"
  >
    <span className="border-surface grid size-8 place-items-center rounded-full border-2 text-sm">{count}</span>
  </span>
);

/** The plates that make up a weight, on a short bar. Decoration: the weight is always written next to it. */
export function Plates({ weightKg }: { weightKg: number }) {
  return (
    <span aria-hidden="true" className="relative flex h-11 items-center gap-0.5 px-2">
      <span className="bg-muted absolute inset-x-0 h-1" />
      {platesFor(weightKg).map(({ kg, color, size }, i) => (
        <span
          key={`${kg}-${i}`}
          className="border-ink relative w-2.5 rounded-xs border"
          style={{ background: color, height: `${size * 100}%` }}
        />
      ))}
    </span>
  );
}
