import type { ClimbResult } from '@allez/api-client';

/** Grades are numbers in the API: VB is -1, V0 is 0, up to V17. */
export const GRADES = Array.from({ length: 19 }, (_, i) => i - 1);

export const formatGrade = (grade: number) => (grade < 0 ? 'VB' : `V${grade}`);

export const RESULT_LABELS: Record<ClimbResult, string> = {
  Flash: 'Flash',
  Redpoint: 'Redpoint',
  Project: 'Project',
};

/** Usual hold colours. The API accepts any text, so unknown names must still display. */
export const HOLD_COLORS: Record<string, string> = {
  Red: '#d92d20',
  Orange: '#f79009',
  Yellow: '#fdd835',
  Green: '#17914b',
  Blue: '#1f6fe5',
  Purple: '#7a3fd0',
  Pink: '#ee5fa7',
  White: '#ffffff',
  Grey: '#8b909c',
  Black: '#1b1c20',
};

export const holdColor = (name: string | null | undefined) => HOLD_COLORS[name ?? ''] ?? '#c3c7d1';

export const formatPercent = (share: number) => `${Math.round(share * 100)}%`;

/** Lettering that stays readable on a hold: light on dark colours, dark on bright ones. */
export function holdInk(name: string | null | undefined) {
  const channels = [1, 3, 5].map((at) => {
    const value = parseInt(holdColor(name).slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
  return luminance > 0.24 ? '#10211b' : '#ffffff';
}

/** Corner radii in pixels, clockwise from the top left. Holds are never quite round, and not all alike. */
const HOLD_SHAPES = [
  [22, 16, 20, 13],
  [14, 22, 15, 20],
  [20, 13, 22, 17],
  [16, 21, 12, 22],
] as const;

export const holdShape = (grade: number) => HOLD_SHAPES[(grade + 1) % HOLD_SHAPES.length]!;
