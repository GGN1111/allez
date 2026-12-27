import { useCreateWorkout, useUpdateWorkout, type WorkoutDetail } from '@allez/api-client';
import type { FormEvent } from 'react';
import { Dialog, ErrorNotice, Field, FormActions, Input, TextArea } from '../../components/ui';
import { today } from '../../lib/dates';
import { formOptional, formText } from '../../lib/forms';

export function WorkoutForm({
  workout,
  onSaved,
  onClose,
}: {
  workout?: WorkoutDetail;
  onSaved: (workout: WorkoutDetail) => void;
  onClose: () => void;
}) {
  const create = useCreateWorkout({ mutation: { onSuccess: onSaved } });
  const update = useUpdateWorkout({ mutation: { onSuccess: onSaved } });
  const save = workout ? update : create;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = {
      localDate: formText(form, 'localDate'),
      title: formOptional(form, 'title'),
      notes: formOptional(form, 'notes'),
    };
    if (workout) update.mutate({ id: workout.id, data });
    else create.mutate({ data });
  }

  return (
    <Dialog title={workout ? 'Edit workout' : 'New workout'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Date">
          <Input name="localDate" type="date" min="2000-01-01" defaultValue={workout?.localDate ?? today()} required />
        </Field>
        <Field label="Title (optional)">
          <Input name="title" maxLength={100} placeholder="Pull day" defaultValue={workout?.title ?? ''} />
        </Field>
        <Field label="Notes (optional)">
          <TextArea name="notes" maxLength={2000} defaultValue={workout?.notes ?? ''} />
        </Field>
        <ErrorNotice error={save.error} />
        <FormActions submit="Save workout" pending={save.isPending} onCancel={onClose} />
      </form>
    </Dialog>
  );
}
