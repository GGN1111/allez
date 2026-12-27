import { useGetSessions } from '@allez/api-client';
import { formatDate } from '@allez/core';
import { keepPreviousData } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { GradeTag } from '../../components/marks';
import { Button, Empty, LinkRow, LinkRows, Page, Pager, QueryView } from '../../components/ui';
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
            <LinkRows>
              {items.map((s) => (
                <LinkRow key={s.id} to={`/sessions/${s.id}`}>
                  <span className="flex w-15 shrink-0 justify-center">
                    {s.topGrade != null && <GradeTag grade={s.topGrade} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-bold">{formatDate(s.localDate)}</span>
                    <span className="text-muted block truncate">
                      {s.gymName ?? 'Outdoors or another gym'}
                      {s.durationMinutes ? `, ${s.durationMinutes} min` : ''}
                    </span>
                  </span>
                  <span>
                    <strong>{s.sendCount}</strong> of {s.climbCount} sent
                  </span>
                </LinkRow>
              ))}
            </LinkRows>
            <Pager page={page} pageSize={pageSize} total={total} onChange={(p) => setSearch({ page: String(p) })} />
          </>
        )}
      </QueryView>
      {adding && <SessionForm onSaved={(s) => void navigate(`/sessions/${s.id}`)} onClose={() => setAdding(false)} />}
    </Page>
  );
}
