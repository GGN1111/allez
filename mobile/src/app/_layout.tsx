import {
  AtkinsonHyperlegible_400Regular,
  AtkinsonHyperlegible_700Bold,
} from '@expo-google-fonts/atkinson-hyperlegible';
import { BowlbyOne_400Regular } from '@expo-google-fonts/bowlby-one';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useEffect, useMemo } from 'react';
import { restoreSession, useSession } from '../auth/session';
import { FONT, useTheme } from '../components/theme';
import { StoreContext } from '../db/hooks';
import { registerBackgroundSync } from '../sync/background';
import { openAccount, startAutoSync } from '../sync/service';

void SplashScreen.preventAutoHideAsync();
void restoreSession();

export default function RootLayout() {
  const [fontsReady, fontError] = useFonts({
    AtkinsonHyperlegible_400Regular,
    AtkinsonHyperlegible_700Bold,
    BowlbyOne_400Regular,
  });
  const session = useSession();
  const theme = useTheme();
  const ready = (fontsReady || fontError !== null) && session.status !== 'loading';

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);
  if (!ready) return null;

  const signedIn = session.status === 'signedIn';
  return (
    <AccountProvider userId={signedIn ? session.user.id : null} expired={signedIn && session.expired}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.brand },
          headerTintColor: '#ffffff',
          headerTitleStyle: { fontFamily: FONT.bold },
          headerShadowVisible: false,
          headerBackTitle: 'Back',
          contentStyle: { backgroundColor: theme.page },
        }}
      >
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="session/[id]" options={{ title: 'Session' }} />
          <Stack.Screen name="edit-session/[id]" options={{ title: 'Edit session' }} />
          <Stack.Screen name="climb/[id]" options={{ title: 'Edit climb' }} />
          <Stack.Screen name="workout/[id]" options={{ title: 'Workout' }} />
          <Stack.Screen name="edit-workout/[id]" options={{ title: 'Edit workout' }} />
          <Stack.Screen name="set/[id]" options={{ title: 'Edit set' }} />
          <Stack.Screen name="p/[code]" options={{ title: 'Problem' }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn || session.expired}>
          <Stack.Screen name="sign-in" options={{ title: '', headerShown: signedIn }} />
          <Stack.Screen name="register" options={{ title: '' }} />
        </Stack.Protected>
      </Stack>
    </AccountProvider>
  );
}

function AccountProvider({
  userId,
  expired,
  children,
}: {
  userId: string | null;
  expired: boolean;
  children: ReactNode;
}) {
  const store = useMemo(() => (userId ? openAccount(userId).store : null), [userId]);
  useEffect(() => {
    if (!store || expired) return;
    void registerBackgroundSync();
    return startAutoSync(store);
  }, [store, expired]);
  return <StoreContext value={store}>{children}</StoreContext>;
}
