import { formatDate, today } from '@allez/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { useUser } from '../../auth/session';
import { Picker } from '../../components/Picker';
import { GradeTag } from '../../components/marks';
import { SyncStatus } from '../../components/SyncStatus';
import { ThisWeek } from '../../components/ThisWeek';
import { Button, Card, Screen, styles, Tile, TileList, Txt } from '../../components/ui';
import { refreshProblems } from '../../db/catalog';
import { useLogs, useStore } from '../../db/hooks';
import type { LogStore } from '../../db/LogStore';
import { gymName, gymOptions } from '../../db/options';
import { StyleSheet, View } from 'react-native';

const readSessions = (store: LogStore) =>
  store.list('sessions', 50).map((session) => {
    const climbs = store.children('climbs', session.id);
    const sends = climbs.filter((c) => c.data.result !== 'Project').map((c) => c.data.grade);
    return {
      ...session,
      gym: gymName(store, session.data.gymId),
      climbs: climbs.length,
      sends: sends.length,
      top: sends.length > 0 ? Math.max(...sends) : null,
    };
  });

export default function ClimbScreen() {
  const user = useUser();
  const store = useStore();
  const sessions = useLogs(readSessions);
  const gyms = useLogs(gymOptions);
  const [picked, setPicked] = useState<string | null | undefined>(undefined);
  // The home gym, unless the user picks another. It may arrive only with the first sync.
  const gymId = picked !== undefined ? picked : gyms.some((g) => g.value === user.homeGymId) ? user.homeGymId! : null;
  const current = sessions.find((s) => s.data.localDate === today());

  function pickGym(id: string | null) {
    setPicked(id);
    if (id) void refreshProblems(store, id).catch(() => undefined); // offline: the last list still works
  }

  function start() {
    const id = store.create('sessions', { localDate: today(), gymId, durationMinutes: null, notes: null });
    router.push(`/session/${id}`);
  }

  return (
    <Screen top title="Climb" band={<ThisWeek />}>
      <SyncStatus />
      <Card>
        {current ? (
          <>
            <Txt kind="heading">Today at {current.gym}</Txt>
            <Button label="Continue session" onPress={() => router.push(`/session/${current.id}`)} />
          </>
        ) : (
          <>
            <Picker label="Where are you climbing?" options={gyms} value={gymId ?? null} onChange={pickGym} />
            <Button label="Start session" onPress={start} />
          </>
        )}
      </Card>
      {sessions.length > 0 && <Txt kind="heading">Sessions</Txt>}
      <TileList>
        {sessions.map((s) => (
          <Tile key={s.id} onPress={() => router.push(`/session/${s.id}`)}>
            <View style={local.grade}>{s.top !== null && <GradeTag grade={s.top} />}</View>
            <View style={styles.fill}>
              <Txt kind="strong">{formatDate(s.data.localDate)}</Txt>
              <Txt color="muted" numberOfLines={1}>
                {s.gym}
              </Txt>
              <Txt color="muted">
                {s.sends} of {s.climbs} sent
              </Txt>
            </View>
          </Tile>
        ))}
      </TileList>
    </Screen>
  );
}

const local = StyleSheet.create({ grade: { width: 60 } });
