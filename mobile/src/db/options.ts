import type { ProblemDto } from '@allez/api-client';
import { formatGrade } from '@allez/core';
import type { Option } from '../components/Picker';
import { readGyms, readProblems } from './catalog';
import type { LogStore } from './LogStore';

export const NO_GYM = 'Outdoors or another gym';

export const gymName = (store: LogStore, id: string | null | undefined) =>
  id ? (readGyms(store).find((g) => g.id === id)?.name ?? 'Closed gym') : NO_GYM;

/** Keeps the current gym in the list even after it has closed. */
export function gymOptions(store: LogStore, current?: string | null): Option[] {
  const options: Option[] = readGyms(store).map((g) => ({ value: g.id, label: g.name, detail: g.city }));
  if (current && !options.some((o) => o.value === current)) options.push({ value: current, label: 'Closed gym' });
  return [{ value: null, label: NO_GYM }, ...options];
}

export const problemTitle = (p: ProblemDto) => p.name ?? `${p.color} ${formatGrade(p.grade)}`;

export const problemOptions = (store: LogStore, gymId: string): Option[] => [
  { value: null, label: 'Not listed' },
  ...readProblems(store, gymId).map((p) => ({
    value: p.id,
    label: `${formatGrade(p.grade)} ${p.color}${p.name ? `, ${p.name}` : ''}`,
    detail: p.wallName,
  })),
];
