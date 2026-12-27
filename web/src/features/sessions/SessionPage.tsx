import { type ClimbDto, type SessionDetail, useDeleteClimb, useDeleteSession, useGetSession } from '@allez/api-client';
import { formatDate, RESULT_LABELS } from '@allez/core';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { GradeTag } from '../../components/marks';
import { Button, Card, ConfirmButton, Empty, Page, PageQuery } from '../../components/ui';
import { ClimbForm } from './ClimbForm';
import { ClimbMedia } from './ClimbMedia';
import { SessionForm } from './SessionForm';

export function SessionPage() {
  const { id = '' } = useParams();
  const query = useGetSession(id);
  return <PageQuery query={query}>{(session) => <SessionView session={session} />}</PageQuery>;
}

function SessionView({ session }: { session: SessionDetail }) {
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<'edit' | 'add' | null>(null);
  const remove = useDeleteSession({ mutation: { onSuccess: () => navigate('/sessions', { replace: true }) } });
  const close = () => setDialog(null);

  return (
    <Page
      title={formatDate(session.localDate)}
      lead={`${session.gymName ?? 'Outdoors or another gym'}${session.durationMinutes ? `, ${session.durationMinutes} min` : ''}`}
      actions={
        <>
          <Button onClick={() => setDialog('add')}>Add a climb</Button>
          <Button variant="secondary" onClick={() => setDialog('edit')}>
            Edit session
          </Button>
          <ConfirmButton
            label="Delete session"
            title="Delete this session?"
            body="Its climbs and beta are deleted too, here and on your phone. This cannot be undone."
            action={{ ...remove, mutate: () => remove.mutate({ id: session.id }) }}
          />
        </>
      }
    >
      {session.notes && <p className="mb-6 max-w-prose whitespace-pre-wrap">{session.notes}</p>}
      {session.climbs.length === 0 ? (
        <Empty>
          <p>No climbs in this session yet.</p>
          <Button onClick={() => setDialog('add')}>Add a climb</Button>
        </Empty>
      ) : (
        <Card>
          <ul className="divide-line divide-y-2">
            {session.climbs.map((climb) => (
              <ClimbRow key={climb.id} session={session} climb={climb} />
            ))}
          </ul>
        </Card>
      )}
      {dialog === 'add' && <ClimbForm session={session} onClose={close} />}
      {dialog === 'edit' && <SessionForm session={session} onSaved={close} onClose={close} />}
    </Page>
  );
}

function ClimbRow({ session, climb }: { session: SessionDetail; climb: ClimbDto }) {
  const [editing, setEditing] = useState(false);
  const [showBeta, setShowBeta] = useState(false);
  const remove = useDeleteClimb();
  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-4">
        <GradeTag grade={climb.grade} color={climb.color} />
        <div className="min-w-40 flex-1">
          <p className="text-lg font-bold">{climb.problemName ?? RESULT_LABELS[climb.result]}</p>
          <p className="text-muted">
            {climb.problemName && `${RESULT_LABELS[climb.result]}, `}
            {climb.attempts} {climb.attempts === 1 ? 'attempt' : 'attempts'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 max-sm:-ml-2">
          <Button variant="quiet" aria-expanded={showBeta} onClick={() => setShowBeta(!showBeta)}>
            {showBeta ? 'Hide beta' : 'Beta'}
          </Button>
          <Button variant="quiet" onClick={() => setEditing(true)}>
            Edit
          </Button>
          <ConfirmButton
            quiet
            label="Delete"
            title="Delete this climb?"
            body="Its beta is deleted too. This cannot be undone."
            action={{ ...remove, mutate: () => remove.mutate({ id: climb.id }) }}
          />
        </div>
      </div>
      {climb.notes && <p className="mt-3 max-w-prose whitespace-pre-wrap">{climb.notes}</p>}
      {showBeta && <ClimbMedia climb={climb} />}
      {editing && <ClimbForm session={session} climb={climb} onClose={() => setEditing(false)} />}
    </li>
  );
}
