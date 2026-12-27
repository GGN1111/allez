import {
  type ExerciseDto,
  getActiveProblems,
  getExercises,
  getGyms,
  getProblemByCode,
  type GymDto,
  type ProblemDto,
} from '@allez/api-client';
import type { LogStore } from './LogStore';

/** Gyms, problems and exercises, kept on the device so that picking and scanning work without a connection. */
export const readGyms = (store: LogStore) => store.getSetting<GymDto[]>('gyms') ?? [];
export const readExercises = (store: LogStore) => store.getSetting<ExerciseDto[]>('exercises') ?? [];
export const readProblems = (store: LogStore, gymId: string) =>
  store.getSetting<ProblemDto[]>(`problems:${gymId}`) ?? [];

const MAX_AGE = 15 * 60 * 1000;

export async function refreshCatalog(store: LogStore, homeGymId: string | null | undefined, force: boolean) {
  const age = Date.now() - (store.getSetting<number>('catalogAt') ?? 0);
  if (!force && age >= 0 && age < MAX_AGE) return;

  const [gyms, exercises] = await Promise.all([getGyms(), getExercises()]);
  store.saveSetting('gyms', gyms);
  store.saveSetting('exercises', exercises);

  // Only the gyms this climber uses. Others download when chosen.
  const used = [homeGymId, ...store.list('sessions', 20).map((s) => s.data.gymId)];
  const wanted = gyms.filter((gym) => used.includes(gym.id));
  await Promise.all(wanted.map((gym) => refreshProblems(store, gym.id)));
  store.saveSetting('catalogAt', Date.now());
}

export async function refreshProblems(store: LogStore, gymId: string) {
  store.saveSetting(`problems:${gymId}`, await getActiveProblems(gymId));
}

/** Looks on the device first, so a scan at the wall is instant and works offline. */
export async function findProblem(store: LogStore, code: string): Promise<ProblemDto> {
  for (const gym of readGyms(store)) {
    const problem = readProblems(store, gym.id).find((p) => p.shortCode === code);
    if (problem) return problem;
  }
  return getProblemByCode(code);
}
