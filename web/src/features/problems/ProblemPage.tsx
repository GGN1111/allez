import { type ProblemDto, useGetProblemByCode, useGetProblemMedia, useReportMedia } from '@allez/api-client';
import { formatDate, formatGrade } from '@allez/core';
import { type FormEvent, useState } from 'react';
import { useParams } from 'react-router';
import { MEDIA_QUERY, MediaView } from '../../components/MediaView';
import { GradeTag } from '../../components/marks';
import {
  Button,
  Dialog,
  Empty,
  ErrorNotice,
  Field,
  FormActions,
  Page,
  PageQuery,
  QueryView,
  TextArea,
} from '../../components/ui';
import { formText } from '../../lib/forms';

/** Where a scanned QR code leads. */
export function ProblemPage() {
  const { shortCode = '' } = useParams();
  const query = useGetProblemByCode(shortCode);
  return <PageQuery query={query}>{(problem) => <ProblemView problem={problem} />}</PageQuery>;
}

function ProblemView({ problem }: { problem: ProblemDto }) {
  const media = useGetProblemMedia(problem.id, { query: MEDIA_QUERY });
  return (
    <Page
      title={problem.name ?? `${problem.color} ${formatGrade(problem.grade)}`}
      lead={`${problem.wallName}, ${problem.gymName}`}
    >
      {problem.archivedAt && (
        <p role="status" className="bg-surface mb-6 p-4 font-bold">
          This problem has been taken down. Its beta is still here.
        </p>
      )}
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <GradeTag grade={problem.grade} color={problem.color} />
        <p>
          Set by {problem.setterName}
          <span className="text-muted block">{formatDate(problem.dateSet)}</span>
        </p>
      </div>
      <h2 className="mb-4 text-xl">Beta</h2>
      <QueryView query={media}>
        {(items) =>
          items.length === 0 ? (
            <Empty>Nobody has shared beta yet. Log this problem in a session to add yours.</Empty>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2">
              {items.map((item) => (
                <li key={item.id} className="grid content-start gap-2">
                  <MediaView url={item.url} contentType={item.contentType} />
                  <div className="flex items-center justify-between">
                    <span>{item.climberName}</span>
                    <ReportButton mediaId={item.id} />
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
    </Page>
  );
}

function ReportButton({ mediaId }: { mediaId: string }) {
  const [open, setOpen] = useState(false);
  const report = useReportMedia({ mutation: { onSuccess: () => setOpen(false) } });
  if (report.isSuccess)
    return (
      <span role="status" className="text-muted">
        Reported. Staff will take a look.
      </span>
    );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    report.mutate({ id: mediaId, data: { reason: formText(new FormData(event.currentTarget), 'reason') } });
  }

  return (
    <>
      <Button variant="quiet" onClick={() => setOpen(true)}>
        Report
      </Button>
      {open && (
        <Dialog title="Report this beta" onClose={() => setOpen(false)}>
          <form onSubmit={submit} className="grid gap-4">
            <Field label="What is wrong with it?">
              <TextArea name="reason" maxLength={500} required />
            </Field>
            <ErrorNotice error={report.error} />
            <FormActions submit="Send report" pending={report.isPending} onCancel={() => setOpen(false)} />
          </form>
        </Dialog>
      )}
    </>
  );
}
