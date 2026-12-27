import { formatDate, today } from '@allez/core';
import { router } from 'expo-router';
import { View } from 'react-native';
import { SetTag } from '../../components/marks';
import { SyncStatus } from '../../components/SyncStatus';
import { ThisWeek } from '../../components/ThisWeek';
import { Button, Screen, styles, Tile, TileList, Txt } from '../../components/ui';
import { useLogs, useStore } from '../../db/hooks';
import type { LogStore } from '../../db/LogStore';

const readWorkouts = (store: LogStore) =>
  store.list('workouts', 50).map((w) => ({ ...w, sets: store.children('workoutSets', w.id).length }));

export default function TrainScreen() {
  const store = useStore();
  const workouts = useLogs(readWorkouts);

  function start() {
    const id = store.create('workouts', { localDate: today(), title: null, notes: null });
    router.push(`/workout/${id}`);
  }

  return (
    <Screen top title="Train" band={<ThisWeek />}>
      <SyncStatus />
      <Button label="Start workout" onPress={start} />
      {workouts.length === 0 && <Txt color="muted">Strength, core and hangboard work goes here.</Txt>}
      <TileList>
        {workouts.map((w) => (
          <Tile key={w.id} onPress={() => router.push(`/workout/${w.id}`)}>
            <SetTag count={w.sets} />
            <View style={styles.fill}>
              <Txt kind="strong">{w.data.title ?? 'Workout'}</Txt>
              <Txt color="muted">
                {formatDate(w.data.localDate)}, {w.sets} {w.sets === 1 ? 'set' : 'sets'}
              </Txt>
            </View>
          </Tile>
        ))}
      </TileList>
    </Screen>
  );
}
