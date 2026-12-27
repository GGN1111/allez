import { useGetWorkouts } from '@allez/api-client';
import { keepPreviousData } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Button, Empty, Page, Pager, QueryView } from '../../components/ui';
import { formatDate } from '../../lib/dates';
import { WorkoutForm } from './WorkoutForm';

export function WorkoutsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const page = Math.max(1, Number(search.get('page')) || 1);
  const [adding, setAdding] = useState(false);
  const workouts = useGetWorkouts({ page }, { query: { placeholderData: keepPreviousData } });

  return (
    <Page title="Training" actions={<Button onClick={() => setAdding(true)}>New workout</Button>}>
      <QueryView query={workouts}>
        {({ items, pageSize, total }) => (
          <>
            {items.length === 0 && (
              <Empty>
                <p>No workouts yet. Log strength work, core or hangboarding here.</p>
                <Button onClick={() => setAdding(true)}>New workout</Button>
              </Empty>
            )}
            <ul className="grid gap-2">
              {items.map((w) => (
                <li key={w.id}>
                  <Link
                    to={`/workouts/${w.id}`}
                    className="border-line bg-surface hover:border-link flex items-center gap-4 rounded-lg border p-4"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-lg font-semibold">{w.title ?? 'Workout'}</span>
                      <span className="text-muted">{formatDate(w.localDate)}</span>
                    </span>
                    <span className="font-semibold">
                      {w.setCount} {w.setCount === 1 ? 'set' : 'sets'}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Pager page={page} pageSize={pageSize} total={total} onChange={(p) => setSearch({ page: String(p) })} />
          </>
        )}
      </QueryView>
      {adding && <WorkoutForm onSaved={(w) => void navigate(`/workouts/${w.id}`)} onClose={() => setAdding(false)} />}
    </Page>
  );
}
