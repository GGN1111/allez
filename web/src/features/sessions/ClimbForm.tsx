import {
  type ClimbDto,
  type ClimbResult,
  type SessionDetail,
  useAddClimb,
  useGetActiveProblems,
  useUpdateClimb,
} from '@allez/api-client';
import { type FormEvent, useState } from 'react';
import { Dialog, ErrorNotice, Field, FormActions, Input, Select, TextArea } from '../../components/ui';
import { formatGrade, GRADES, HOLD_COLORS, RESULT_LABELS } from '../../lib/climbing';
import { formOptional } from '../../lib/forms';

export function ClimbForm({
  session,
  climb,
  onClose,
}: {
  session: SessionDetail;
  climb?: ClimbDto;
  onClose: () => void;
}) {
  const problems = useGetActiveProblems(session.gymId ?? '', { query: { enabled: !!session.gymId } });
  const [problemId, setProblemId] = useState(climb?.problemId ?? '');
  const [grade, setGrade] = useState(climb?.grade ?? 3);
  const [color, setColor] = useState(climb?.color ?? '');
  const [result, setResult] = useState<ClimbResult>(climb?.result ?? 'Redpoint');
  const [attempts, setAttempts] = useState(String(climb?.attempts ?? 2));

  const add = useAddClimb({ mutation: { onSuccess: onClose } });
  const update = useUpdateClimb({ mutation: { onSuccess: onClose } });
  const save = climb ? update : add;

  function chooseProblem(id: string) {
    setProblemId(id);
    const problem = problems.data?.find((p) => p.id === id);
    if (!problem) return;
    setGrade(problem.grade);
    setColor(problem.color);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = {
      problemId: problemId || null,
      grade,
      color: color || null,
      attempts: result === 'Flash' ? 1 : Number(attempts),
      result,
      notes: formOptional(new FormData(event.currentTarget), 'notes'),
    };
    if (climb) update.mutate({ id: climb.id, data });
    else add.mutate({ id: session.id, data });
  }

  // The problem may have been taken down since the climb was logged.
  const isListed = problems.data?.some((p) => p.id === climb?.problemId);
  const colors = Object.keys(HOLD_COLORS);
  if (color && !colors.includes(color)) colors.push(color);

  return (
    <Dialog title={climb ? 'Edit climb' : 'Add a climb'} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        {session.gymId && (
          <Field label="Problem" hint="Choosing one fills in the grade and colour.">
            <Select value={problemId} onChange={(e) => chooseProblem(e.target.value)}>
              <option value="">Not listed</option>
              {climb?.problemId && !isListed && (
                <option value={climb.problemId}>{climb.problemName ?? 'Problem'} (no longer up)</option>
              )}
              {problems.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.wallName}: {formatGrade(p.grade)} {p.color}
                  {p.name ? `, ${p.name}` : ''}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <div className="grid grid-cols-2 gap-4">
          <Field label="Grade">
            <Select value={grade} onChange={(e) => setGrade(Number(e.target.value))}>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {formatGrade(g)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Hold colour">
            <Select value={color} onChange={(e) => setColor(e.target.value)}>
              <option value="">Not set</option>
              {colors.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Result">
            <Select value={result} onChange={(e) => setResult(e.target.value as ClimbResult)}>
              <option value="Flash">{RESULT_LABELS.Flash}: first try</option>
              <option value="Redpoint">{RESULT_LABELS.Redpoint}: sent it</option>
              <option value="Project">{RESULT_LABELS.Project}: not yet</option>
            </Select>
          </Field>
          <Field label="Attempts today">
            <Input
              type="number"
              min={1}
              max={1000}
              required
              value={result === 'Flash' ? '1' : attempts}
              disabled={result === 'Flash'}
              onChange={(e) => setAttempts(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Notes (optional)">
          <TextArea name="notes" maxLength={2000} defaultValue={climb?.notes ?? ''} />
        </Field>
        <ErrorNotice error={problems.error ?? save.error} />
        <FormActions submit="Save climb" pending={save.isPending} onCancel={onClose} />
      </form>
    </Dialog>
  );
}
