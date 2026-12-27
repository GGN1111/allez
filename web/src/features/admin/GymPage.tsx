import {
  type GymDto,
  type ProblemDto,
  useAdminGetGyms,
  useAdminGetProblems,
  useAdminGetWalls,
  useArchiveProblem,
  useResetWall,
  type WallDto,
} from '@allez/api-client';
import { formatDate, formatGrade } from '@allez/core';
import { keepPreviousData } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { GradeTag } from '../../components/marks';
import {
  Button,
  ButtonLink,
  Card,
  ConfirmButton,
  Empty,
  Field,
  Page,
  PageQuery,
  Pager,
  QueryView,
  Select,
} from '../../components/ui';
import { GymForm } from './GymsPage';
import { ProblemForm } from './ProblemForm';
import { WallForm } from './WallForm';

export function GymPage() {
  const { gymId = '' } = useParams();
  const gyms = useAdminGetGyms();
  const walls = useAdminGetWalls(gymId);
  return (
    <PageQuery query={gyms}>
      {(list) => {
        const gym = list.find((g) => g.id === gymId);
        if (!gym) return <Page title="Gym not found">Choose a gym from the list.</Page>;
        return <PageQuery query={walls}>{(data) => <GymView gym={gym} walls={data} />}</PageQuery>;
      }}
    </PageQuery>
  );
}

function GymView({ gym, walls }: { gym: GymDto; walls: WallDto[] }) {
  const [dialog, setDialog] = useState<'gym' | 'wall' | 'problem' | null>(null);
  const close = () => setDialog(null);
  return (
    <Page
      title={gym.name}
      lead={gym.city}
      actions={
        <>
          {walls.length > 0 && <Button onClick={() => setDialog('problem')}>New problem</Button>}
          <Button variant={walls.length > 0 ? 'secondary' : 'primary'} onClick={() => setDialog('wall')}>
            New wall
          </Button>
          <ButtonLink variant="secondary" to={`/admin/gyms/${gym.id}/labels`}>
            Print QR labels
          </ButtonLink>
          <Button variant="secondary" onClick={() => setDialog('gym')}>
            Edit gym
          </Button>
        </>
      }
    >
      <h2 className="mb-4 text-xl">Walls</h2>
      {walls.length === 0 ? (
        <Empty>
          <p>Add a wall or sector, such as “Slab” or “Cave”.</p>
          <Button onClick={() => setDialog('wall')}>New wall</Button>
        </Empty>
      ) : (
        <>
          <Card className="mb-8">
            <ul className="divide-line divide-y-2">
              {walls.map((wall) => (
                <WallRow key={wall.id} wall={wall} />
              ))}
            </ul>
          </Card>
          <Problems gymId={gym.id} walls={walls} />
        </>
      )}
      {dialog === 'gym' && <GymForm gym={gym} onClose={close} />}
      {dialog === 'wall' && <WallForm gymId={gym.id} nextOrder={walls.length + 1} onClose={close} />}
      {dialog === 'problem' && <ProblemForm walls={walls} onClose={close} />}
    </Page>
  );
}

function WallRow({ wall }: { wall: WallDto }) {
  const [editing, setEditing] = useState(false);
  const reset = useResetWall();
  return (
    <li className="flex flex-wrap items-center gap-4 py-2 first:pt-0 last:pb-0">
      <span className="min-w-32 flex-1 text-lg font-bold">
        {wall.name}
        {!wall.isActive && <span className="text-muted font-normal">, hidden from climbers</span>}
      </span>
      {reset.isSuccess && (
        <span role="status" className="text-muted">
          {reset.data.archivedCount} archived
        </span>
      )}
      <div className="flex gap-2 max-sm:-ml-2">
        <Button variant="quiet" onClick={() => setEditing(true)}>
          Edit
        </Button>
        <ConfirmButton
          quiet
          label="Reset wall"
          title={`Reset ${wall.name}?`}
          body="Every problem on this wall is archived. Climbers keep their logs, but the problems cannot be put back."
          action={{ ...reset, mutate: () => reset.mutate({ id: wall.id }) }}
        />
      </div>
      {editing && (
        <WallForm gymId={wall.gymId} wall={wall} nextOrder={wall.sortOrder} onClose={() => setEditing(false)} />
      )}
    </li>
  );
}

function Problems({ gymId, walls }: { gymId: string; walls: WallDto[] }) {
  const [search, setSearch] = useSearchParams();
  const page = Math.max(1, Number(search.get('page')) || 1);
  const wallId = search.get('wall') ?? '';
  const archived = search.get('show') === 'archived';
  const problems = useAdminGetProblems(
    { gymId, wallId: wallId || undefined, archived, page },
    { query: { placeholderData: keepPreviousData } },
  );

  // A new filter starts again at page one.
  function filter(name: string, value: string) {
    const next = new URLSearchParams(search);
    next.delete('page');
    if (value) next.set(name, value);
    else next.delete(name);
    setSearch(next, { replace: true });
  }

  return (
    <>
      <h2 className="mb-4 text-xl">Problems</h2>
      <div className="mb-4 grid max-w-lg grid-cols-2 gap-4">
        <Field label="Wall">
          <Select value={wallId} onChange={(e) => filter('wall', e.target.value)}>
            <option value="">All walls</option>
            {walls.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Status">
          <Select value={archived ? 'archived' : ''} onChange={(e) => filter('show', e.target.value)}>
            <option value="">On the wall</option>
            <option value="archived">Archived</option>
          </Select>
        </Field>
      </div>
      <QueryView query={problems}>
        {({ items, pageSize, total }) =>
          items.length === 0 ? (
            <Empty>{archived ? 'Nothing has been archived here.' : 'No problems are up here.'}</Empty>
          ) : (
            <>
              <Card>
                <ul className="divide-line divide-y-2">
                  {items.map((p) => (
                    <ProblemRow key={p.id} problem={p} walls={walls} />
                  ))}
                </ul>
              </Card>
              <Pager
                page={page}
                pageSize={pageSize}
                total={total}
                onChange={(p) => {
                  const next = new URLSearchParams(search);
                  next.set('page', String(p));
                  setSearch(next);
                }}
              />
            </>
          )
        }
      </QueryView>
    </>
  );
}

function ProblemRow({ problem, walls }: { problem: ProblemDto; walls: WallDto[] }) {
  const [editing, setEditing] = useState(false);
  const archive = useArchiveProblem();
  return (
    <li className="flex flex-wrap items-center gap-4 py-4 first:pt-0 last:pb-0">
      <GradeTag grade={problem.grade} color={problem.color} />
      <div className="min-w-44 flex-1">
        <p className="text-lg font-bold">{problem.name ?? `${problem.color} ${formatGrade(problem.grade)}`}</p>
        <p className="text-muted">
          {problem.wallName}, {problem.setterName}, {formatDate(problem.dateSet)}
        </p>
      </div>
      <span className="text-muted tabular-nums">{problem.shortCode}</span>
      {!problem.archivedAt && (
        <div className="flex gap-2 max-sm:-ml-2">
          <Button variant="quiet" onClick={() => setEditing(true)}>
            Edit
          </Button>
          <ConfirmButton
            quiet
            label="Archive"
            title="Archive this problem?"
            body="It disappears from the climbers’ list and cannot be put back. Existing logs keep it."
            action={{ ...archive, mutate: () => archive.mutate({ id: problem.id }) }}
          />
        </div>
      )}
      {editing && <ProblemForm walls={walls} problem={problem} onClose={() => setEditing(false)} />}
    </li>
  );
}
