import { useAddWorkoutSet, useGetExercises, useUpdateWorkoutSet, type WorkoutSetDto } from '@allez/api-client';
import { type FormEvent, useState } from 'react';
import { Dialog, ErrorNotice, Field, FormActions, Input, QueryView, Select } from '../../components/ui';
import { formNumber } from '../../lib/forms';

export function SetForm({
  workoutId,
  editId,
  template,
  position,
  onClose,
}: {
  workoutId: string;
  editId?: string;
  template?: WorkoutSetDto;
  position: number;
  onClose: () => void;
}) {
  const exercises = useGetExercises({ query: { staleTime: Infinity } });
  const [exerciseId, setExerciseId] = useState(template?.exerciseId ?? '');
  const add = useAddWorkoutSet({ mutation: { onSuccess: onClose } });
  const update = useUpdateWorkoutSet({ mutation: { onSuccess: onClose } });
  const save = editId ? update : add;

  // Show only the inputs that make sense for the exercise.
  const tracking = exercises.data?.find((e) => e.id === exerciseId)?.trackingType;
  const isTimed = tracking === 'Duration' || tracking === 'WeightAndDuration';
  const isWeighted = tracking === 'WeightAndReps' || tracking === 'WeightAndDuration';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = {
      exerciseId,
      position,
      reps: formNumber(form, 'reps'),
      weightKg: formNumber(form, 'weightKg'),
      durationSeconds: formNumber(form, 'durationSeconds'),
      rpe: formNumber(form, 'rpe'),
    };
    if (editId) update.mutate({ id: editId, data });
    else add.mutate({ id: workoutId, data });
  }

  return (
    <Dialog title={editId ? 'Edit set' : 'Add a set'} onClose={onClose}>
      <QueryView query={exercises}>
        {(list) => (
          <form onSubmit={submit} className="grid gap-4">
            <Field label="Exercise">
              <Select value={exerciseId} onChange={(e) => setExerciseId(e.target.value)} required>
                <option value="">Choose an exercise</option>
                {[...new Set(list.map((e) => e.category))].sort().map((category) => (
                  <optgroup key={category} label={category}>
                    {list
                      .filter((e) => e.category === category)
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </Select>
            </Field>
            {tracking && (
              <div className="grid grid-cols-2 gap-4">
                {isTimed ? (
                  <Field label="Seconds">
                    <Input
                      name="durationSeconds"
                      type="number"
                      min={1}
                      max={86400}
                      defaultValue={template?.durationSeconds ?? ''}
                      required
                    />
                  </Field>
                ) : (
                  <Field label="Reps">
                    <Input name="reps" type="number" min={1} max={1000} defaultValue={template?.reps ?? ''} required />
                  </Field>
                )}
                {isWeighted && (
                  <Field label="Weight in kg">
                    <Input
                      name="weightKg"
                      type="number"
                      min={0}
                      max={1000}
                      step={0.25}
                      defaultValue={template?.weightKg ?? ''}
                    />
                  </Field>
                )}
                <Field label="Effort, RPE 1 to 10">
                  <Input name="rpe" type="number" min={1} max={10} step={0.5} defaultValue={template?.rpe ?? ''} />
                </Field>
              </div>
            )}
            <ErrorNotice error={save.error} />
            <FormActions submit="Save set" pending={save.isPending} onCancel={onClose} />
          </form>
        )}
      </QueryView>
    </Dialog>
  );
}
