import { useGetActiveProblems, useGetGyms } from '@allez/api-client';
import { formatDate, formatGrade } from '@allez/core';
import { Link, useSearchParams } from 'react-router';
import { useUser } from '../../auth/session';
import { GradeTag } from '../../components/marks';
import { Empty, Field, Page, QueryView, Select } from '../../components/ui';

export function ProblemsPage() {
  const user = useUser();
  const gyms = useGetGyms();
  const [search, setSearch] = useSearchParams();
  const chosen = search.get('gym') ?? user.homeGymId;
  const gym = gyms.data?.find((g) => g.id === chosen) ?? gyms.data?.[0];

  return (
    <Page title="Problems">
      <QueryView query={gyms}>
        {(list) =>
          gym ? (
            <>
              <div className="mb-8 max-w-xs">
                <Field label="Gym">
                  <Select value={gym.id} onChange={(e) => setSearch({ gym: e.target.value }, { replace: true })}>
                    {list.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}, {g.city}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <ProblemList key={gym.id} gymId={gym.id} />
            </>
          ) : (
            <Empty>No gym uses Allez! yet.</Empty>
          )
        }
      </QueryView>
    </Page>
  );
}

function ProblemList({ gymId }: { gymId: string }) {
  const query = useGetActiveProblems(gymId);
  return (
    <QueryView query={query}>
      {(problems) => {
        if (problems.length === 0) return <Empty>No problems are up at this gym right now.</Empty>;
        return [...Map.groupBy(problems, (p) => p.wallId)].map(([wallId, onWall]) => (
          <section key={wallId} className="mb-8">
            <h2 className="mb-4 text-xl">{onWall[0]?.wallName}</h2>
            <ul className="bg-surface grid gap-x-6 p-2 sm:grid-cols-2 sm:p-4 lg:grid-cols-3">
              {onWall.map((p) => (
                <li key={p.id}>
                  <Link
                    to={`/p/${p.shortCode}`}
                    className="hover:bg-accent hover:text-on-accent flex items-center gap-4 p-2 hover:[--muted:var(--on-accent)]"
                  >
                    <GradeTag grade={p.grade} color={p.color} />
                    <span className="min-w-0">
                      <span className="block truncate font-bold">{p.name ?? `${p.color} ${formatGrade(p.grade)}`}</span>
                      <span className="text-muted block truncate text-sm">
                        {p.setterName}, {formatDate(p.dateSet)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ));
      }}
    </QueryView>
  );
}
