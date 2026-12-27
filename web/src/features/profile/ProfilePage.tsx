import { useGetGyms, useUpdateProfile } from '@allez/api-client';
import type { FormEvent } from 'react';
import { updateUser, useUser } from '../../auth/session';
import { Button, Card, ErrorNotice, Field, Input, Page, QueryView, Select } from '../../components/ui';
import { formOptional, formText } from '../../lib/forms';

export function ProfilePage() {
  const user = useUser();
  const gyms = useGetGyms();
  const save = useUpdateProfile({ mutation: { onSuccess: updateUser } });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save.mutate({ data: { displayName: formText(form, 'displayName'), homeGymId: formOptional(form, 'homeGymId') } });
  }

  return (
    <Page title="Profile" lead={user.email}>
      <Card className="max-w-lg">
        <QueryView query={gyms}>
          {(list) => (
            <form onSubmit={submit} className="grid gap-4">
              <Field label="Email">
                <Input value={user.email} disabled />
              </Field>
              <Field label="Name" hint="Shown next to beta you share.">
                <Input name="displayName" defaultValue={user.displayName} maxLength={50} required />
              </Field>
              <Field label="Home gym" hint="Preselected for new sessions.">
                <Select name="homeGymId" defaultValue={user.homeGymId ?? ''}>
                  <option value="">None</option>
                  {list.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}, {g.city}
                    </option>
                  ))}
                </Select>
              </Field>
              <ErrorNotice error={save.error} />
              <div className="flex items-center gap-4">
                <Button type="submit" pending={save.isPending}>
                  Save profile
                </Button>
                {save.isSuccess && <span role="status">Profile saved.</span>}
              </div>
            </form>
          )}
        </QueryView>
      </Card>
    </Page>
  );
}
