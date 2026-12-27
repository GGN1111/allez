import type { WorkoutSetData } from '@allez/api-client';
import { formatDate } from '@allez/core';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { Plates } from '../../components/marks';
import { SetForm } from '../../components/SetForm';
import { Button, ErrorNotice, Screen, styles, Tile, TileList, Txt } from '../../components/ui';
import { readExercises } from '../../db/catalog';
import { useLogs, useStore } from '../../db/hooks';
import type { LogStore } from '../../db/LogStore';
import { Gone } from '../../components/Gone';

export default function WorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const read = useCallback(
    (from: LogStore) => ({
      workout: from.get('workouts', id),
      sets: from.children('workoutSets', id),
      exercises: readExercises(from),
    }),
    [id],
  );
  const { workout, sets, exercises } = useLogs(read);
  if (!workout) return <Gone what="workout" />;
  const last = sets.at(-1);

  return (
    <Screen
      title={workout.data.title ?? 'Workout'}
      lead={formatDate(workout.data.localDate)}
      band={<Button variant="secondary" label="Edit workout" onPress={() => router.push(`/edit-workout/${id}`)} />}
      footer={
        exercises.length > 0 ? (
          <SetForm
            exercises={exercises}
            initial={last?.data}
            submit="Add set"
            onSubmit={(values) =>
              store.create('workoutSets', { ...values, workoutId: id, position: (last?.data.position ?? 0) + 1 })
            }
          />
        ) : (
          <Txt color="muted">The exercise list downloads with the first sync. Connect once to get it.</Txt>
        )
      }
    >
      <ErrorNotice error={workout.error} />
      {workout.data.notes && <Txt>{workout.data.notes}</Txt>}
      <TileList>
        {sets.map((set) => (
          <Tile key={set.id} onPress={() => router.push(`/set/${set.id}`)}>
            <View style={styles.fill}>
              <Txt kind="strong">{exercises.find((e) => e.id === set.data.exerciseId)?.name ?? 'Exercise'}</Txt>
              <Txt color="muted">{describe(set.data)}</Txt>
              {set.error && <Txt color="danger">{set.error}</Txt>}
            </View>
            {set.data.weightKg ? <Plates weightKg={set.data.weightKg} /> : null}
          </Tile>
        ))}
      </TileList>
    </Screen>
  );
}

const describe = ({ reps, weightKg, durationSeconds, rpe }: WorkoutSetData) =>
  [
    reps && `${reps} ${reps === 1 ? 'rep' : 'reps'}`,
    durationSeconds && `${durationSeconds} s`,
    weightKg && `${weightKg} kg`,
    rpe && `RPE ${rpe}`,
  ]
    .filter(Boolean)
    .join(', ');
