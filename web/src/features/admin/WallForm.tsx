import { useCreateWall, useUpdateWall, type WallDto } from '@allez/api-client';
import type { FormEvent } from 'react';
import { Checkbox, Dialog, ErrorNotice, Field, FormActions, Input } from '../../components/ui';
import { formNumber, formText } from '../../lib/forms';

export function WallForm({
  gymId,
  wall,
  nextOrder,
  onClose,
}: {
  gymId: string;
  wall?: WallDto;
  nextOrder: number;
  onClose: () => void;
}) {
  const create = useCreateWall({ mutation: { onSuccess: onClose } });
  const update = useUpdateWall({ mutation: { onSuccess: onClose } });
  const save = wall ? update : create;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = {
      gymId,
      name: formText(form, 'name'),
      sortOrder: formNumber(form, 'sortOrder') ?? 0,
      isActive: form.has('isActive'),
    };
    if (wall) update.mutate({ id: wall.id, data });
    else create.mutate({ data });
  }

  return (
    <Dialog title={wall ? 'Edit wall' : 'New wall'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Name">
          <Input name="name" maxLength={100} defaultValue={wall?.name} required />
        </Field>
        <Field label="Position in the list" hint="Lower numbers come first.">
          <Input name="sortOrder" type="number" min={0} max={10000} defaultValue={nextOrder} required />
        </Field>
        <Checkbox name="isActive" label="Visible to climbers" defaultChecked={wall?.isActive ?? true} />
        <ErrorNotice error={save.error} />
        <FormActions submit="Save wall" pending={save.isPending} onCancel={onClose} />
      </form>
    </Dialog>
  );
}
