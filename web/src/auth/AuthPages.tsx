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
    <div className="grid min-h-dvh grid-rows-[auto_1fr] md:grid-cols-[3fr_2fr] md:grid-rows-1">
      <div className="band relative overflow-hidden">
        <Wall />
        <div className="relative p-6 md:p-12">
          <p className="font-display text-5xl leading-none md:text-8xl">Allez!</p>
          <p className="mt-4 text-lg md:text-xl">Your climbs and your lifts, in one log.</p>
        </div>
      </div>
      <main className="bg-surface flex flex-col p-6 md:justify-center md:p-12">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="mb-6 text-3xl">{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}

// Every bolt sits on the grid below: 36 plus a multiple of 72.
const HOLDS = [
  [180, 684, 1, -8, '#ffc61a'],
  [396, 612, 0.85, 12, '#ffc61a'],
  [252, 468, 0.9, 170, '#ffc61a'],
  [468, 396, 0.85, -14, '#ffc61a'],
  [612, 252, 1.05, 186, '#ffc61a'],
  [108, 540, 0.5, 20, '#ffffff'],
  [540, 540, 0.55, 160, '#ffffff'],
] as const;

/** A training wall with its grid of bolt holes, a problem in yellow, and a loaded bar on the floor below. */
function Wall() {
  return (
    <svg
      viewBox="0 0 720 900"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 hidden size-full md:block"
      aria-hidden="true"
    >
      <defs>
        <pattern id="bolts" width="72" height="72" patternUnits="userSpaceOnUse">
          <circle cx="36" cy="36" r="4" fill="#09352a" />
        </pattern>
      </defs>
      <rect y="216" width="720" height="564" fill="url(#bolts)" />
      {HOLDS.map(([x, y, size, turn, fill]) => (
        <g key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
          <path d="M-60 4C-62-28-34-46 2-46S64-28 60 6 28 46-4 44-58 34-60 4Z" fill={fill} />
          <circle r="7" fill="#10211b" />
        </g>
      ))}
      <rect y="780" width="720" height="120" fill="#09281f" />
      <rect x="60" y="806" width="600" height="8" fill="#cfe0d8" />
      {[
        [96, 74, '#c8281f'],
        [122, 74, '#1f5fbf'],
        [148, 56, '#17804a'],
        [556, 56, '#17804a'],
        [582, 74, '#1f5fbf'],
        [608, 74, '#c8281f'],
      ].map(([x, r, fill]) => (
        <rect key={x} x={x} y={810 - Number(r)} width="20" height={Number(r) * 2} rx="4" fill={String(fill)} />
      ))}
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
        <Link className="font-bold underline decoration-2 underline-offset-4" to="/register" state={state}>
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
        <Link className="font-bold underline decoration-2 underline-offset-4" to="/login" state={state}>
          Sign in
        </Link>
      </p>
    </AuthPage>
  );
}
