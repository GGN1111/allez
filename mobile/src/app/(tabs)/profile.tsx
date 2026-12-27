import { updateProfile } from '@allez/api-client';
import { formatDate } from '@allez/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { updateUser, useUser } from '../../auth/session';
import { Picker } from '../../components/Picker';
import { SyncStatus } from '../../components/SyncStatus';
import { Button, Card, ErrorNotice, Screen, styles, Tile, Txt } from '../../components/ui';
import { useLogs, useStore } from '../../db/hooks';
import type { LogStore } from '../../db/LogStore';
import { gymOptions } from '../../db/options';
import { signOutAndForget, syncNow, useSyncState } from '../../sync/service';

const readSync = (store: LogStore) => ({ syncedAt: store.getSetting<number>('syncedAt'), refused: store.refused() });

export default function ProfileScreen() {
  const user = useUser();
  const store = useStore();
  const state = useSyncState();
  const gyms = useLogs(gymOptions);
  const { syncedAt, refused } = useLogs(readSync);
  const [error, setError] = useState<unknown>(null);
  const [leaving, setLeaving] = useState(false);

  async function setHomeGym(homeGymId: string | null) {
    setError(null);
    try {
      await updateUser(await updateProfile({ displayName: user.displayName, homeGymId }));
    } catch (e) {
      setError(e);
    }
  }

  async function leave() {
    setLeaving(true);
    await syncNow();
    const unsent = store.count('pending');
    if (unsent === 0) return signOutAndForget(user.id);
    setLeaving(false);
    Alert.alert(
      'Sign out and lose entries?',
      `${unsent} ${unsent === 1 ? 'entry has' : 'entries have'} not reached the server. Signing out deletes ${unsent === 1 ? 'it' : 'them'} for good.`,
      [
        { text: 'Stay signed in', style: 'cancel' },
        { text: 'Sign out', style: 'destructive', onPress: () => void signOutAndForget(user.id) },
      ],
    );
  }

  return (
    <Screen top>
      <Txt kind="title">{user.displayName}</Txt>
      <Txt color="muted">{user.email}</Txt>

      <Txt kind="heading">Sync</Txt>
      <SyncStatus />
      {syncedAt !== null && (
        <Txt color="muted">Last synced {new Date(syncedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</Txt>
      )}
      <Button label="Sync now" busy={state === 'syncing'} onPress={() => void syncNow({ manual: true })} />

      {refused.length > 0 && (
        <Card>
          <Txt kind="strong">Needs your attention</Txt>
          <Txt color="muted">The server did not accept these. Open each one to correct or delete it.</Txt>
          {refused.map((entry) => (
            <Tile key={entry.id} onPress={() => router.push(entry.href)}>
              <View style={styles.fill}>
                <Txt kind="strong">{entry.label + (entry.date ? `, ${formatDate(entry.date)}` : '')}</Txt>
                <Txt color="danger">{entry.error}</Txt>
              </View>
            </Tile>
          ))}
        </Card>
      )}

      <Txt kind="heading">Home gym</Txt>
      <Picker
        label="Preselected for new sessions"
        options={gyms}
        value={user.homeGymId ?? null}
        onChange={(id) => void setHomeGym(id)}
      />
      <ErrorNotice error={error} />

      <Button variant="danger" label="Sign out" busy={leaving} onPress={() => void leave()} />
    </Screen>
  );
}
