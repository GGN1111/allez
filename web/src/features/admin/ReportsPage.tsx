import { type ReportDto, useGetReports, useResolveReport } from '@allez/api-client';
import { keepPreviousData } from '@tanstack/react-query';
import { useState } from 'react';
import { MediaView } from '../../components/MediaView';
import { Button, Card, ConfirmButton, Empty, ErrorNotice, Page, Pager, QueryView } from '../../components/ui';

export function ReportsPage() {
  const [page, setPage] = useState(1);
  const reports = useGetReports({ page }, { query: { placeholderData: keepPreviousData, refetchOnWindowFocus: false } });
  return (
    <Page title="Reported beta">
      <QueryView query={reports}>
        {({ items, pageSize, total }) => (
          <>
            {items.length === 0 && <Empty>Nothing to review. New reports from climbers appear here.</Empty>}
            <ul className="grid gap-4 md:grid-cols-2">
              {items.map((report) => (
                <li key={report.id}>
                  <ReportCard report={report} />
                </li>
              ))}
            </ul>
            <Pager page={page} pageSize={pageSize} total={total} onChange={setPage} />
          </>
        )}
      </QueryView>
    </Page>
  );
}

function ReportCard({ report }: { report: ReportDto }) {
  const resolve = useResolveReport();
  return (
    <Card className="grid gap-4">
      {report.url ? (
        <MediaView url={report.url} contentType={report.contentType} />
      ) : (
        <p className="text-muted">The climber has already deleted this file.</p>
      )}
      <p className="break-words whitespace-pre-wrap">{report.reason}</p>
      <ErrorNotice error={resolve.error} />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          pending={resolve.isPending}
          onClick={() => resolve.mutate({ id: report.id, data: { decision: 'Dismiss' } })}
        >
          Keep it
        </Button>
        <ConfirmButton
          label="Remove beta"
          title="Remove this beta?"
          body="The file is deleted for everyone, and all reports about it are closed."
          action={{ ...resolve, mutate: () => resolve.mutate({ id: report.id, data: { decision: 'RemoveMedia' } }) }}
        />
      </div>
    </Card>
  );
}
