import { useQueryClient } from '@tanstack/react-query';
import { Suspense } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { isAdmin, signOut, useUser } from '../auth/session';
import { Spinner } from './ui';

const LINKS = [
  ['/', 'Dashboard'],
  ['/sessions', 'Climbing'],
  ['/workouts', 'Training'],
  ['/problems', 'Problems'],
] as const;

export function Layout() {
  const user = useUser();
  const queries = useQueryClient();

  async function leave() {
    try {
      await signOut();
    } finally {
      queries.clear(); // The next person on this computer must not see cached data.
    }
  }

  return (
    <>
      <header className="bg-brand text-white print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4 sm:px-6">
          <Link to="/" className="font-display py-3 text-3xl leading-none font-bold">
            Allez!
          </Link>
          <nav aria-label="Main" className="order-last -mx-2 flex w-full flex-wrap sm:order-none sm:mx-0 sm:w-auto sm:flex-1">
            {LINKS.map(([to, label]) => (
              <NavItem key={to} to={to} label={label} />
            ))}
            {isAdmin(user) && <NavItem to="/admin" label="Gym admin" />}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <Link to="/profile" className="max-w-40 truncate py-3 font-semibold underline-offset-4 hover:underline">
              {user.displayName}
            </Link>
            <button type="button" onClick={() => void leave()} className="py-3 underline-offset-4 hover:underline">
              Sign out
            </button>
          </div>
        </div>
      </header>
      <Suspense fallback={<Spinner />}>
        <Outlet />
      </Suspense>
    </>
  );
}

const NavItem = ({ to, label }: { to: string; label: string }) => (
  <NavLink
    to={to}
    end={to === '/'}
    className={({ isActive }) =>
      `border-b-4 px-2 pt-4 pb-3 font-semibold sm:px-3 whitespace-nowrap ${isActive ? 'border-accent' : 'border-transparent hover:border-white/40'}`
    }
  >
    {label}
  </NavLink>
);
