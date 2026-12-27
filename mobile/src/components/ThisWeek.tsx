import { startOfWeek, today } from '@allez/core';
import { StyleSheet, View } from 'react-native';
import { useLogs } from '../db/hooks';
import type { LogStore } from '../db/LogStore';
import { HoldMark, PlateMark } from './marks';
import { useTheme } from './theme';
import { Txt } from './ui';

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function readWeek(store: LogStore) {
  const monday = startOfWeek(today());
  const count = (kind: 'sessions' | 'workouts') =>
    store.list(kind, 50).filter((entry) => entry.data.localDate >= monday).length;
  return { sessions: count('sessions'), workouts: count('workouts') };
}

/** The week so far: a hold for every session and a plate for every workout, as on the web dashboard. */
export function ThisWeek() {
  const theme = useTheme();
  const { sessions, workouts } = useLogs(readWeek);
  if (sessions + workouts === 0) return <Txt color="muted">Nothing logged this week yet.</Txt>;
  return (
    <View style={styles.block}>
      <View aria-hidden style={styles.marks}>
        {Array.from({ length: sessions }, (_, i) => (
          <HoldMark key={`s${i}`} size={40} shape={i} color={theme.accent} bolt={theme.brand} />
        ))}
        {Array.from({ length: workouts }, (_, i) => (
          <PlateMark key={`w${i}`} size={36} color="#ffffff" hole={theme.brand} />
        ))}
      </View>
      <Txt color="muted">
        This week: {plural(sessions, 'session')}, {plural(workouts, 'workout')}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 8 },
  marks: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
});
