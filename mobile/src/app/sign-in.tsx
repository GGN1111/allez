import { login } from '@allez/api-client';
import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { signIn, useSession } from '../auth/session';
import { HoldMark, PlateMark } from '../components/marks';
import { useTheme } from '../components/theme';
import { Button, ErrorNotice, Field, Screen } from '../components/ui';
import { settleSync } from '../sync/service';

export default function SignInScreen() {
  const session = useSession();
  const [email, setEmail] = useState(session.status === 'signedIn' ? session.user.email : '');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const auth = await login({ email: email.trim(), password });
      await settleSync();
      await signIn(auth); // The guards in the root layout then show the app.
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }

  return (
    <Screen
      top={session.status !== 'signedIn'}
      title="Allez!"
      titleKind="wordmark"
      lead="Your climbs and your lifts, in one log. It works without a signal too."
      band={<Problem />}
    >
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        onSubmitEditing={() => void submit()}
      />
      <ErrorNotice error={error} />
      <Button label="Sign in" busy={busy} disabled={!email || !password} onPress={() => void submit()} />
      {session.status !== 'signedIn' && (
        <Link href="/register" asChild>
          <Button variant="secondary" label="Create an account" />
        </Link>
      )}
    </Screen>
  );
}

/** Three holds and a plate on the wall. */
function Problem() {
  const theme = useTheme();
  return (
    <View aria-hidden style={local.wall}>
      <HoldMark size={72} shape={0} color={theme.accent} bolt={theme.brand} />
      <View style={local.high}>
        <HoldMark size={60} shape={1} color={theme.accent} bolt={theme.brand} />
      </View>
      <HoldMark size={80} shape={3} color={theme.accent} bolt={theme.brand} />
      <View style={local.high}>
        <PlateMark size={72} color="#ffffff" hole={theme.brand} />
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  wall: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 112 },
  high: { alignSelf: 'flex-start' },
});
