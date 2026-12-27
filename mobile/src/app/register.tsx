import { register } from '@allez/api-client';
import { useState } from 'react';
import { signIn } from '../auth/session';
import { Button, ErrorNotice, Field, Screen, Txt } from '../components/ui';

export default function RegisterScreen() {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await signIn(await register({ displayName: displayName.trim(), email: email.trim(), password }));
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Txt kind="title">Create an account</Txt>
      <Field label="Name" value={displayName} onChangeText={setDisplayName} maxLength={50} autoComplete="name" />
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
        hint="At least 10 characters."
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        maxLength={128}
        autoComplete="new-password"
      />
      <ErrorNotice error={error} />
      <Button
        label="Create account"
        busy={busy}
        disabled={!displayName.trim() || !email || password.length < 10}
        onPress={() => void submit()}
      />
    </Screen>
  );
}
