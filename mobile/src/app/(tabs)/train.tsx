import { formatDate, today } from '@allez/core';
import { router } from 'expo-router';
import { View } from 'react-native';
import { SyncStatus } from '../../components/SyncStatus';
import { Button, Screen, styles, Tile, Txt } from '../../components/ui';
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
    <Screen top>
      <Txt kind="title">Train</Txt>
      <SyncStatus />
      <Button label="Start workout" onPress={start} />
      {workouts.length === 0 && <Txt color="muted">Strength, core and hangboard work goes here.</Txt>}
      {workouts.map((w) => (
        <Tile key={w.id} onPress={() => router.push(`/workout/${w.id}`)}>
          <View style={styles.fill}>
            <Txt kind="strong">{w.data.title ?? 'Workout'}</Txt>
            <Txt color="muted">{formatDate(w.data.localDate)}</Txt>
          </View>
          <Txt kind="strong">
            {w.sets} {w.sets === 1 ? 'set' : 'sets'}
          </Txt>
        </Tile>
      ))}
    </Screen>
  );
}
