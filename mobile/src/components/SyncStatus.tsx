import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { useSession } from '../auth/session';
import { useLogs } from '../db/hooks';
import { syncNow, useSyncState } from '../sync/service';
import { useTheme } from './theme';
import { Txt } from './ui';

/** Always says whether entries are safe on the server. A tap syncs, or leads to what needs attention. */
export function SyncStatus() {
  const theme = useTheme();
  const session = useSession();
  const state = useSyncState();
  const { pending, refused } = useLogs((store) => ({
    pending: store.count('pending'),
    refused: store.count('refused'),
  }));
  const expired = session.status === 'signedIn' && session.expired;

  const waiting = pending === 0 ? '' : ` ${pending} ${pending === 1 ? 'entry is' : 'entries are'} saved on this phone.`;
  const [text, press] = expired
    ? [`Sign in again to sync.${waiting}`, () => router.push('/sign-in')]
    : state === 'syncing'
      ? ['Syncing…', undefined]
      : refused > 0
        ? [
            `${refused} ${refused === 1 ? 'entry needs' : 'entries need'} your attention.`,
            () => router.push('/profile'),
          ]
        : state === 'offline'
          ? [`Offline.${waiting || ' You can keep logging.'}`, () => void syncNow({ manual: true })]
          : state === 'failed'
            ? [`Sync failed. Tap to try again.${waiting}`, () => void syncNow({ manual: true })]
            : [waiting ? `Not synced yet.${waiting}` : 'Everything is synced.', () => void syncNow({ manual: true })];

  return (
    <Pressable
      role="button"
      onPress={press}
      disabled={!press}
      style={[
        local.bar,
        { backgroundColor: theme.surface },
        (expired || refused > 0 || state === 'failed') && { borderWidth: 2, borderColor: theme.danger },
      ]}
    >
      <Txt aria-live="polite" color="muted">
        {text}
      </Txt>
    </Pressable>
  );
}

const local = StyleSheet.create({
  bar: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8 },
});
