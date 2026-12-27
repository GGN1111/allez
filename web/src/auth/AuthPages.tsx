import { useLogin, useRegister } from '@allez/api-client';
import type { FormEvent } from 'react';
import { type Location, Link, Navigate, useLocation } from 'react-router';
import { Button, ErrorNotice, Field, Input, Spinner } from '../components/ui';
import { formText } from '../lib/forms';
import { signIn, useSession } from './session';

const MIN_PASSWORD = 10;

function AuthPage({ title, children }: { title: string; children: React.ReactNode }) {
  const session = useSession();
  const from = (useLocation().state as { from?: Location } | null)?.from ?? '/';
  if (session.status === 'signedIn') return <Navigate to={from} replace />;
  if (session.status === 'loading') return <Spinner label="Signing you in" />;

  return (
    <div className="grid min-h-dvh md:grid-cols-2">
      <div className="bg-brand flex flex-col justify-end gap-8 overflow-hidden p-8 text-white md:p-12">
        <Wall />
        <p className="font-display text-6xl leading-none font-bold md:text-8xl">Allez!</p>
        <p className="max-w-sm text-lg">Log every attempt. See what gets you up the wall.</p>
      </div>
      <main className="bg-surface flex flex-col justify-center p-8 md:p-12">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="mb-6 text-4xl">{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}

/** A line of holds going up the panel, in the hold colours used across the app. */
function Wall() {
  return (
    <svg viewBox="0 0 400 300" className="hidden w-full max-w-lg flex-1 md:block" aria-hidden="true">
      <path
        d="M70 270 150 215 125 140 225 115 300 45"
        fill="none"
        stroke="white"
        strokeWidth="2"
        strokeDasharray="6 7"
        opacity="0.6"
      />
      <path d="M42 268q6-22 30-18t26 18q-4 18-28 17t-28-17z" fill="#ff5a3c" />
      <path d="M118 214q2-24 32-24t36 22q0 20-34 22t-34-20z" fill="#fdd835" />
      <path d="M100 142q-2-22 24-24t30 22q2 22-26 24t-28-22z" fill="#ff5a3c" />
      <path d="M186 112q8-26 42-20t36 26q-6 18-40 16t-38-22z" fill="#fff" />
      <path d="M262 44q6-30 42-28t38 30q-4 26-42 24t-38-26z" fill="#ff5a3c" />
      <circle cx="302" cy="44" r="5" fill="#2743c9" />
      <circle cx="225" cy="113" r="4" fill="#2743c9" />
      <circle cx="127" cy="141" r="4" fill="#2743c9" />
      <circle cx="152" cy="213" r="4" fill="#2743c9" />
      <circle cx="70" cy="267" r="4" fill="#2743c9" />
    </svg>
  );
}

export function LoginPage() {
  const login = useLogin({ mutation: { onSuccess: signIn } });
  const state = useLocation().state as unknown;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate({ data: { email: formText(form, 'email'), password: String(form.get('password')) } });
  }

  return (
    <AuthPage title="Sign in">
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Email">
          <Input name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Password">
          <Input name="password" type="password" autoComplete="current-password" required />
        </Field>
        <ErrorNotice error={login.error} />
        <Button type="submit" pending={login.isPending}>
          Sign in
        </Button>
      </form>
      <p className="text-muted mt-6">
        New here?{' '}
        <Link className="text-link font-semibold underline" to="/register" state={state}>
          Create an account
        </Link>
      </p>
    </AuthPage>
  );
}

export function RegisterPage() {
  const register = useRegister({ mutation: { onSuccess: signIn } });
  const state = useLocation().state as unknown;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    register.mutate({
      data: {
        displayName: formText(form, 'displayName'),
        email: formText(form, 'email'),
        password: String(form.get('password')),
      },
    });
  }

  return (
    <AuthPage title="Create an account">
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Name" hint="Shown next to beta you share.">
          <Input name="displayName" autoComplete="nickname" maxLength={50} required />
        </Field>
        <Field label="Email">
          <Input name="email" type="email" autoComplete="email" maxLength={256} required />
        </Field>
        <Field label="Password" hint={`At least ${MIN_PASSWORD} characters.`}>
          <Input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD}
            maxLength={128}
            required
          />
        </Field>
        <ErrorNotice error={register.error} />
        <Button type="submit" pending={register.isPending}>
          Create account
        </Button>
      </form>
      <p className="text-muted mt-6">
        Already have an account?{' '}
        <Link className="text-link font-semibold underline" to="/login" state={state}>
          Sign in
        </Link>
      </p>
    </AuthPage>
  );
}
