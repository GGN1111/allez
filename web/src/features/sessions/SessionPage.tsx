import { type ClimbDto, type SessionDetail, useDeleteClimb, useDeleteSession, useGetSession } from '@allez/api-client';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Button, Card, ConfirmButton, Empty, GradeTag, Page, QueryView } from '../../components/ui';
import { RESULT_LABELS } from '../../lib/climbing';
import { formatDate } from '../../lib/dates';
import { ClimbForm } from './ClimbForm';
import { ClimbMedia } from './ClimbMedia';
import { SessionForm } from './SessionForm';

export function SessionPage() {
  const { id = '' } = useParams();
  const query = useGetSession(id);
  return <QueryView query={query}>{(session) => <SessionView session={session} />}</QueryView>;
}

function SessionView({ session }: { session: SessionDetail }) {
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<'edit' | 'add' | null>(null);
  const remove = useDeleteSession({ mutation: { onSuccess: () => navigate('/sessions', { replace: true }) } });
  const close = () => setDialog(null);

  return (
    <Page
      title={formatDate(session.localDate)}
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
      <p className="text-muted mb-2">
        {session.gymName ?? 'Outdoors or another gym'}
        {session.durationMinutes ? `, ${session.durationMinutes} min` : ''}
      </p>
      {session.notes && <p className="mb-6 max-w-prose whitespace-pre-wrap">{session.notes}</p>}
      {session.climbs.length === 0 ? (
        <Empty>
          <p>No climbs in this session yet.</p>
          <Button onClick={() => setDialog('add')}>Add a climb</Button>
        </Empty>
      ) : (
        <ul className="grid gap-3">
          {session.climbs.map((climb) => (
            <li key={climb.id}>
              <ClimbCard session={session} climb={climb} />
            </li>
          ))}
        </ul>
      )}
      {dialog === 'add' && <ClimbForm session={session} onClose={close} />}
      {dialog === 'edit' && <SessionForm session={session} onSaved={close} onClose={close} />}
    </Page>
  );
}

function ClimbCard({ session, climb }: { session: SessionDetail; climb: ClimbDto }) {
  const [editing, setEditing] = useState(false);
  const [showBeta, setShowBeta] = useState(false);
  const remove = useDeleteClimb();
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-4">
        <GradeTag grade={climb.grade} color={climb.color} />
        <div className="min-w-40 flex-1">
          <p className="text-lg font-semibold">{climb.problemName ?? RESULT_LABELS[climb.result]}</p>
          <p className="text-muted">
            {climb.problemName && `${RESULT_LABELS[climb.result]}, `}
            {climb.attempts} {climb.attempts === 1 ? 'attempt' : 'attempts'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" aria-expanded={showBeta} onClick={() => setShowBeta(!showBeta)}>
            {showBeta ? 'Hide beta' : 'Beta'}
          </Button>
          <Button variant="secondary" onClick={() => setEditing(true)}>
            Edit
          </Button>
          <ConfirmButton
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
    </Card>
  );
}
