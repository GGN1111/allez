import { type ProblemDto, useCreateProblem, useUpdateProblem, type WallDto } from '@allez/api-client';
import type { FormEvent } from 'react';
import { useUser } from '../../auth/session';
import { Dialog, ErrorNotice, Field, FormActions, Input, Select } from '../../components/ui';
import { formatGrade, GRADES, HOLD_COLORS } from '../../lib/climbing';
import { today } from '../../lib/dates';
import { formOptional, formText } from '../../lib/forms';

export function ProblemForm({
  walls,
  problem,
  onClose,
}: {
  walls: WallDto[];
  problem?: ProblemDto;
  onClose: () => void;
}) {
  const user = useUser();
  const create = useCreateProblem({ mutation: { onSuccess: onClose } });
  const update = useUpdateProblem({ mutation: { onSuccess: onClose } });
  const save = problem ? update : create;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = {
      wallId: formText(form, 'wallId'),
      name: formOptional(form, 'name'),
      grade: Number(form.get('grade')),
      color: formText(form, 'color'),
      setterName: formText(form, 'setterName'),
      dateSet: formText(form, 'dateSet'),
    };
    if (problem) update.mutate({ id: problem.id, data });
    else create.mutate({ data });
  }

  const colors = Object.keys(HOLD_COLORS);
  if (problem && !colors.includes(problem.color)) colors.push(problem.color);

  return (
    <Dialog title={problem ? 'Edit problem' : 'New problem'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Name (optional)">
          <Input name="name" maxLength={100} defaultValue={problem?.name ?? ''} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Wall">
            <Select name="wallId" defaultValue={problem?.wallId}>
              {walls.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Grade">
            <Select name="grade" defaultValue={problem?.grade ?? 3}>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {formatGrade(g)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Hold colour">
            <Select name="color" defaultValue={problem?.color}>
              {colors.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Date set">
            <Input name="dateSet" type="date" min="2000-01-01" defaultValue={problem?.dateSet ?? today()} required />
          </Field>
        </div>
        <Field label="Setter">
          <Input name="setterName" maxLength={100} defaultValue={problem?.setterName ?? user.displayName} required />
        </Field>
        <ErrorNotice error={save.error} />
        <FormActions submit="Save problem" pending={save.isPending} onCancel={onClose} />
      </form>
    </Dialog>
  );
}
