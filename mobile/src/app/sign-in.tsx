import { login } from '@allez/api-client';
import { Link } from 'expo-router';
import { useState } from 'react';
import { signIn, useSession } from '../auth/session';
import { Button, ErrorNotice, Field, Screen, Txt } from '../components/ui';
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
    <Screen top={session.status !== 'signedIn'}>
      <Txt kind="title" style={{ fontSize: 64, lineHeight: 72 }}>
        Allez!
      </Txt>
      <Txt>Log every attempt, even without a signal.</Txt>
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
