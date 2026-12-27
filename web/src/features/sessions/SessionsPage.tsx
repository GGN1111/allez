import { useGetSessions } from '@allez/api-client';
import { keepPreviousData } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Button, Empty, GradeTag, Page, Pager, QueryView } from '../../components/ui';
import { formatDate } from '../../lib/dates';
import { SessionForm } from './SessionForm';

export function SessionsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const page = Math.max(1, Number(search.get('page')) || 1);
  const [adding, setAdding] = useState(search.has('new'));
  const sessions = useGetSessions({ page }, { query: { placeholderData: keepPreviousData } });

  return (
    <Page title="Climbing" actions={<Button onClick={() => setAdding(true)}>New session</Button>}>
      <QueryView query={sessions}>
        {({ items, pageSize, total }) => (
          <>
            {items.length === 0 && (
              <Empty>
                <p>No sessions yet. Start one, then add each problem you try.</p>
                <Button onClick={() => setAdding(true)}>New session</Button>
              </Empty>
            )}
            <ul className="grid gap-2">
              {items.map((s) => (
                <li key={s.id}>
                  <Link
                    to={`/sessions/${s.id}`}
                    className="border-line bg-surface hover:border-link flex items-center gap-4 rounded-lg border p-4"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg font-semibold">{formatDate(s.localDate)}</span>
                      <span className="text-muted block truncate">
                        {s.gymName ?? 'Outdoors or another gym'}
                        {s.durationMinutes ? `, ${s.durationMinutes} min` : ''}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block font-semibold">{s.sendCount} sent</span>
                      <span className="text-muted block">of {s.climbCount}</span>
                    </span>
                    {s.topGrade != null && <GradeTag grade={s.topGrade} />}
                  </Link>
                </li>
              ))}
            </ul>
            <Pager page={page} pageSize={pageSize} total={total} onChange={(p) => setSearch({ page: String(p) })} />
          </>
        )}
      </QueryView>
      {adding && <SessionForm onSaved={(s) => void navigate(`/sessions/${s.id}`)} onClose={() => setAdding(false)} />}
    </Page>
  );
}
