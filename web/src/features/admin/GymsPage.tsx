import { type GymDto, useAdminGetGyms, useCreateGym, useGetAdminOverview, useUpdateGym } from '@allez/api-client';
import { type FormEvent, useState } from 'react';
import {
  Button,
  Checkbox,
  Dialog,
  Empty,
  ErrorNotice,
  Field,
  FormActions,
  Input,
  LinkRow,
  LinkRows,
  Page,
  QueryView,
} from '../../components/ui';
import { formText } from '../../lib/forms';

export function GymsPage() {
  const gyms = useAdminGetGyms();
  const users = useGetAdminOverview().data?.userCount;
  const [adding, setAdding] = useState(false);
  return (
    <Page
      title="Gyms"
      lead={users !== undefined && `${users.toLocaleString()} registered ${users === 1 ? 'person' : 'people'}`}
      actions={<Button onClick={() => setAdding(true)}>New gym</Button>}
    >
      <QueryView query={gyms}>
        {(list) =>
          list.length === 0 ? (
            <Empty>
              <p>Add your gym first. Then you can add walls and problems.</p>
              <Button onClick={() => setAdding(true)}>New gym</Button>
            </Empty>
          ) : (
            <LinkRows>
              {list.map((gym) => (
                <LinkRow key={gym.id} to={`/admin/gyms/${gym.id}`}>
                  <span>
                    <span className="block text-lg font-bold">{gym.name}</span>
                    <span className="text-muted">
                      {gym.city}
                      {!gym.isActive && ', hidden from climbers'}
                    </span>
                  </span>
                </LinkRow>
              ))}
            </LinkRows>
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
