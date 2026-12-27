import {
  useDeleteWorkout,
  useDeleteWorkoutSet,
  useGetWorkout,
  type WorkoutDetail,
  type WorkoutSetDto,
} from '@allez/api-client';
import { formatDate } from '@allez/core';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Plates } from '../../components/marks';
import { Button, Card, ConfirmButton, Empty, Page, PageQuery } from '../../components/ui';
import { SetForm } from './SetForm';
import { WorkoutForm } from './WorkoutForm';

export function WorkoutPage() {
  const { id = '' } = useParams();
  const query = useGetWorkout(id);
  return <PageQuery query={query}>{(workout) => <WorkoutView workout={workout} />}</PageQuery>;
}

function WorkoutView({ workout }: { workout: WorkoutDetail }) {
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<'edit' | 'add' | null>(null);
  const remove = useDeleteWorkout({ mutation: { onSuccess: () => navigate('/workouts', { replace: true }) } });
  const close = () => setDialog(null);
  const last = workout.sets.at(-1);

  return (
    <Page
      title={workout.title ?? 'Workout'}
      lead={formatDate(workout.localDate)}
      actions={
        <>
          <Button onClick={() => setDialog('add')}>Add a set</Button>
          <Button variant="secondary" onClick={() => setDialog('edit')}>
            Edit workout
          </Button>
          <ConfirmButton
            label="Delete workout"
            title="Delete this workout?"
            body="Its sets are deleted too, here and on your phone. This cannot be undone."
            action={{ ...remove, mutate: () => remove.mutate({ id: workout.id }) }}
          />
        </>
      }
    >
      {workout.notes && <p className="mb-6 max-w-prose whitespace-pre-wrap">{workout.notes}</p>}
      {workout.sets.length === 0 ? (
        <Empty>
          <p>No sets in this workout yet.</p>
          <Button onClick={() => setDialog('add')}>Add a set</Button>
        </Empty>
      ) : (
        <Card>
          <ol className="divide-line divide-y-2">
            {workout.sets.map((set) => (
              <SetRow key={set.id} workoutId={workout.id} set={set} />
            ))}
          </ol>
        </Card>
      )}
      {dialog === 'add' && (
        // Most sets repeat the one before, so start from it.
        <SetForm workoutId={workout.id} template={last} position={(last?.position ?? 0) + 1} onClose={close} />
      )}
      {dialog === 'edit' && <WorkoutForm workout={workout} onSaved={close} onClose={close} />}
    </Page>
  );
}

function SetRow({ workoutId, set }: { workoutId: string; set: WorkoutSetDto }) {
  const [editing, setEditing] = useState(false);
  const remove = useDeleteWorkoutSet();
  return (
    <li className="flex flex-wrap items-center gap-4 py-4 first:pt-0 last:pb-0">
      <div className="min-w-40 flex-1">
        <p className="text-lg font-bold">{set.exerciseName}</p>
        <p className="text-muted">{describeSet(set)}</p>
      </div>
      {set.weightKg ? <Plates weightKg={set.weightKg} /> : null}
      <div className="flex gap-2 max-sm:-ml-2">
        <Button variant="quiet" onClick={() => setEditing(true)}>
          Edit
        </Button>
        <ConfirmButton
          quiet
          label="Delete"
          title="Delete this set?"
          body="This cannot be undone."
          action={{ ...remove, mutate: () => remove.mutate({ id: set.id }) }}
        />
      </div>
      {editing && (
        <SetForm
          workoutId={workoutId}
          editId={set.id}
          template={set}
          position={set.position}
          onClose={() => setEditing(false)}
        />
      )}
    </li>
  );
}

export function describeSet({ reps, weightKg, durationSeconds, rpe }: WorkoutSetDto) {
  return [
    reps && `${reps} ${reps === 1 ? 'rep' : 'reps'}`,
    durationSeconds && `${durationSeconds} s`,
    weightKg && `${weightKg} kg`,
    rpe && `RPE ${rpe}`,
  ]
    .filter(Boolean)
    .join(', ');
}
