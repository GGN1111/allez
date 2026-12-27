import { type GymDto, useAdminGetGyms, useCreateGym, useGetAdminOverview, useUpdateGym } from '@allez/api-client';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { Button, Checkbox, Dialog, Empty, ErrorNotice, Field, FormActions, Input, Page, QueryView } from '../../components/ui';
import { formText } from '../../lib/forms';

export function GymsPage() {
  const gyms = useAdminGetGyms();
  const users = useGetAdminOverview().data?.userCount;
  const [adding, setAdding] = useState(false);
  return (
    <Page title="Gyms" actions={<Button onClick={() => setAdding(true)}>New gym</Button>}>
      {users !== undefined && (
        <p className="text-muted mb-4">
          {users.toLocaleString()} registered {users === 1 ? 'person' : 'people'}
        </p>
      )}
      <QueryView query={gyms}>
        {(list) =>
          list.length === 0 ? (
            <Empty>
              <p>Add your gym first. Then you can add walls and problems.</p>
              <Button onClick={() => setAdding(true)}>New gym</Button>
            </Empty>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {list.map((gym) => (
                <li key={gym.id}>
                  <Link
                    to={`/admin/gyms/${gym.id}`}
                    className="border-line bg-surface hover:border-link block rounded-lg border p-4"
                  >
                    <span className="block text-lg font-semibold">{gym.name}</span>
                    <span className="text-muted">
                      {gym.city}
                      {!gym.isActive && ', hidden from climbers'}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
      {adding && <GymForm onClose={() => setAdding(false)} />}
    </Page>
  );
}

export function GymForm({ gym, onClose }: { gym?: GymDto; onClose: () => void }) {
  const create = useCreateGym({ mutation: { onSuccess: onClose } });
  const update = useUpdateGym({ mutation: { onSuccess: onClose } });
  const save = gym ? update : create;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = { name: formText(form, 'name'), city: formText(form, 'city'), isActive: form.has('isActive') };
    if (gym) update.mutate({ id: gym.id, data });
    else create.mutate({ data });
  }

  return (
    <Dialog title={gym ? 'Edit gym' : 'New gym'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Name">
          <Input name="name" maxLength={100} defaultValue={gym?.name} required />
        </Field>
        <Field label="City">
          <Input name="city" maxLength={100} defaultValue={gym?.city} required />
        </Field>
        <Checkbox name="isActive" label="Visible to climbers" defaultChecked={gym?.isActive ?? true} />
        <ErrorNotice error={save.error} />
        <FormActions submit="Save gym" pending={save.isPending} onCancel={onClose} />
      </form>
    </Dialog>
  );
}
