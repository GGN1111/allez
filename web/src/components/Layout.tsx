import { useQueryClient } from '@tanstack/react-query';
import { Suspense } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { isAdmin, signOut, useUser } from '../auth/session';
import { COLUMN, Spinner } from './ui';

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
      <header className="band border-line border-b-2 print:hidden">
        <div className={`${COLUMN} flex flex-wrap items-center gap-x-6`}>
          <Link to="/" className="font-display py-4 text-2xl leading-none">
            Allez!
          </Link>
          <nav
            aria-label="Main"
            className="order-last -mx-2.5 flex w-[calc(100%+1.25rem)] flex-wrap pb-3 sm:order-none sm:mx-0 sm:w-auto sm:flex-1 sm:pb-0"
          >
            {LINKS.map(([to, label]) => (
              <NavItem key={to} to={to} label={label} />
            ))}
            {isAdmin(user) && <NavItem to="/admin" label="Gym admin" />}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <Link
              to="/profile"
              className="max-w-40 truncate py-3 font-bold decoration-2 underline-offset-4 hover:underline"
            >
              {user.displayName}
            </Link>
            <button
              type="button"
              onClick={() => void leave()}
              className="py-3 decoration-2 underline-offset-4 hover:underline"
            >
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

/** The current area is marked with a strip of tape, like the start of a problem. */
const NavItem = ({ to, label }: { to: string; label: string }) => (
  <NavLink
    to={to}
    end={to === '/'}
    className={({ isActive }) =>
      `px-2.5 py-2 font-bold sm:px-4 whitespace-nowrap ${isActive ? 'tape text-on-accent hover:text-on-press' : 'decoration-2 underline-offset-4 hover:underline'}`
    }
  >
    {label}
  </NavLink>
);
