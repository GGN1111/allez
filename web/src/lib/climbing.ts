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
