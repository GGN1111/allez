import { type ProblemDto, useGetProblemByCode, useGetProblemMedia, useReportMedia } from '@allez/api-client';
import { type FormEvent, useState } from 'react';
import { useParams } from 'react-router';
import { MEDIA_QUERY, MediaView } from '../../components/MediaView';
import { Button, Dialog, Empty, ErrorNotice, Field, FormActions, GradeTag, Page, QueryView, TextArea } from '../../components/ui';
import { formatGrade } from '../../lib/climbing';
import { formatDate } from '../../lib/dates';
import { formText } from '../../lib/forms';

/** Where a scanned QR code leads. */
export function ProblemPage() {
  const { shortCode = '' } = useParams();
  const query = useGetProblemByCode(shortCode);
  return <QueryView query={query}>{(problem) => <ProblemView problem={problem} />}</QueryView>;
}

function ProblemView({ problem }: { problem: ProblemDto }) {
  const media = useGetProblemMedia(problem.id, { query: MEDIA_QUERY });
  return (
    <Page title={problem.name ?? `${problem.color} ${formatGrade(problem.grade)}`}>
      {problem.archivedAt && (
        <p role="status" className="border-line bg-surface mb-4 rounded-lg border p-4 font-semibold">
          This problem has been taken down. Its beta is still here.
        </p>
      )}
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <GradeTag grade={problem.grade} color={problem.color} />
        <p>
          {problem.wallName}, {problem.gymName}
          <span className="text-muted block">
            Set by {problem.setterName}, {formatDate(problem.dateSet)}
          </span>
        </p>
      </div>
      <h2 className="mb-3 text-2xl">Beta</h2>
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
      <Button variant="secondary" onClick={() => setOpen(true)}>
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
