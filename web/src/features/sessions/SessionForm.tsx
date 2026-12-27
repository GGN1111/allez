import { type SessionDetail, useCreateSession, useGetGyms, useUpdateSession } from '@allez/api-client';
import type { FormEvent } from 'react';
import { useUser } from '../../auth/session';
import { Dialog, ErrorNotice, Field, FormActions, Input, Select, Spinner, TextArea } from '../../components/ui';
import { today } from '../../lib/dates';
import { formNumber, formOptional, formText } from '../../lib/forms';

/** Creates a session, or edits the one it is given. */
export function SessionForm({
  session,
  onSaved,
  onClose,
}: {
  session?: SessionDetail;
  onSaved: (session: SessionDetail) => void;
  onClose: () => void;
}) {
  const user = useUser();
  const gyms = useGetGyms();
  const create = useCreateSession({ mutation: { onSuccess: onSaved } });
  const update = useUpdateSession({ mutation: { onSuccess: onSaved } });
  const save = session ? update : create;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = {
      localDate: formText(form, 'localDate'),
      gymId: formOptional(form, 'gymId'),
      durationMinutes: formNumber(form, 'durationMinutes'),
      notes: formOptional(form, 'notes'),
    };
    if (session) update.mutate({ id: session.id, data });
    else create.mutate({ data });
  }

  // A gym that has closed is missing from the list, but an old session must keep it.
  const options = [...(gyms.data ?? [])];
  if (session?.gymId && !options.some((g) => g.id === session.gymId))
    options.push({ id: session.gymId, name: session.gymName ?? 'Closed gym', city: '', isActive: false });

  return (
    <Dialog title={session ? 'Edit session' : 'New session'} onClose={onClose}>
      {gyms.isPending ? (
        <Spinner />
      ) : (
        <form onSubmit={submit} className="grid gap-4">
          <Field label="Date">
            <Input name="localDate" type="date" min="2000-01-01" defaultValue={session?.localDate ?? today()} required />
          </Field>
          <Field label="Gym">
            <Select name="gymId" defaultValue={(session ? session.gymId : defaultGym(user.homeGymId, options)) ?? ''}>
              <option value="">Outdoors or another gym</option>
              {options.map((gym) => (
                <option key={gym.id} value={gym.id}>
                  {gym.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Duration in minutes (optional)">
            <Input name="durationMinutes" type="number" min={1} max={1440} defaultValue={session?.durationMinutes ?? ''} />
          </Field>
          <Field label="Notes (optional)">
            <TextArea name="notes" maxLength={2000} defaultValue={session?.notes ?? ''} />
          </Field>
          <ErrorNotice error={gyms.error ?? save.error} />
          <FormActions submit="Save session" pending={save.isPending} onCancel={onClose} />
        </form>
      )}
    </Dialog>
  );
}

const defaultGym = (homeGymId: string | null | undefined, options: { id: string }[]) =>
  options.some((g) => g.id === homeGymId) ? homeGymId : null;
