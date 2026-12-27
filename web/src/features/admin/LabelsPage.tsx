import { useAdminGetWalls, useGetActiveProblems } from '@allez/api-client';
import { formatGrade, holdColor, holdShape } from '@allez/core';
import { QRCodeSVG } from 'qrcode.react';
import { useParams, useSearchParams } from 'react-router';
import { Button, Empty, Field, Page, QueryView, Select } from '../../components/ui';

/** Labels outlive any one deployment, so production should set the address explicitly. */
const PUBLIC_URL = import.meta.env['VITE_PUBLIC_URL'] ?? window.location.origin;

export function LabelsPage() {
  const { gymId = '' } = useParams();
  const [search, setSearch] = useSearchParams();
  const wallId = search.get('wall') ?? '';
  const walls = useAdminGetWalls(gymId);
  const problems = useGetActiveProblems(gymId);

  return (
    <Page
      title="QR labels"
      lead={`Codes open ${PUBLIC_URL}`}
      actions={<Button onClick={() => window.print()}>Print</Button>}
    >
      <div className="mb-6 max-w-xs print:hidden">
        <Field label="Wall">
          <Select
            value={wallId}
            onChange={(e) => setSearch(e.target.value ? { wall: e.target.value } : {}, { replace: true })}
          >
            <option value="">All walls</option>
            {walls.data?.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <QueryView query={problems}>
        {(all) => {
          const shown = all.filter((p) => !wallId || p.wallId === wallId);
          if (shown.length === 0) return <Empty>No problems are up here, so there is nothing to print.</Empty>;
          return (
            <ul className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
              {shown.map((p) => (
                // Always black on white: scanners need the contrast, and so does paper.
                <li
                  key={p.id}
                  className="flex break-inside-avoid items-center gap-4 border-2 border-black bg-white p-4 text-black"
                >
                  <QRCodeSVG
                    value={`${PUBLIC_URL}/p/${p.shortCode}`}
                    size={120}
                    level="M"
                    marginSize={2}
                    title={`QR code for ${p.shortCode}`}
                  />
                  <div className="min-w-0">
                    <p className="font-display flex items-center gap-3 text-4xl leading-none">
                      {formatGrade(p.grade)}
                      <span
                        className="h-8 w-10 border-2 border-black print:[print-color-adjust:exact]"
                        style={{
                          background: holdColor(p.color),
                          borderRadius: holdShape(p.grade)
                            .map((r) => `${r}px`)
                            .join(' '),
                        }}
                      />
                    </p>
                    <p className="mt-2 font-bold">{p.name ?? p.color}</p>
                    <p>
                      {p.wallName}, {p.setterName}
                    </p>
                    <p className="font-bold tracking-wide">{p.shortCode}</p>
                  </div>
                </li>
              ))}
            </ul>
          );
        }}
      </QueryView>
    </Page>
  );
}
