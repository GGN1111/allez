import type { ClimbResult, ProblemDto } from '@allez/api-client';
import { formatDate, RESULT_LABELS, today } from '@allez/core';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { LogButtons } from '../../components/LogButtons';
import { GradeTag } from '../../components/marks';
import { Button, Card, ErrorNotice, Row, Screen, styles, Txt } from '../../components/ui';
import { findProblem } from '../../db/catalog';
import { useLogs, useStore } from '../../db/hooks';
import type { LogStore } from '../../db/LogStore';
import { problemTitle } from '../../db/options';

/** Where a scanned label leads. */
export default function ProblemScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const store = useStore();
  const [problem, setProblem] = useState<ProblemDto | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    findProblem(store, code).then(
      (found) => current && setProblem(found),
      (e: unknown) => current && setError(e),
    );
    return () => {
      current = false;
    };
  }, [store, code, attempt]);

  if (problem) return <ProblemView problem={problem} />;
  return (
    <Screen>
      {error ? (
        <>
          <ErrorNotice error={error} />
          <Button
            label="Try again"
            onPress={() => {
              setError(null);
              setAttempt(attempt + 1);
            }}
          />
        </>
      ) : (
        <Txt color="muted">Looking up {code}…</Txt>
      )}
    </Screen>
  );
}

function ProblemView({ problem }: { problem: ProblemDto }) {
  const store = useStore();
  const read = useCallback((from: LogStore) => from.climbsOnProblem(problem.id), [problem.id]);
  const history = useLogs(read);

  function log(result: ClimbResult, attempts: number) {
    // Goes into today's session at this gym, which starts with the first climb.
    const session = store
      .list('sessions', 20)
      .find((s) => s.data.localDate === today() && s.data.gymId === problem.gymId);
    const sessionId =
      session?.id ??
      store.create('sessions', { localDate: today(), gymId: problem.gymId, durationMinutes: null, notes: null });
    store.create('climbs', {
      sessionId,
      problemId: problem.id,
      grade: problem.grade,
      color: problem.color,
      attempts,
      result,
      notes: null,
    });
    router.replace(`/session/${sessionId}`);
  }

  return (
    <Screen
      title={problemTitle(problem)}
      band={
        <Row>
          <GradeTag grade={problem.grade} color={problem.color} />
          <Txt style={styles.fill}>
            {problem.wallName}, {problem.gymName}
          </Txt>
        </Row>
      }
      footer={problem.archivedAt ? undefined : <LogButtons onLog={log} />}
    >
      <Txt color="muted">
        Set by {problem.setterName}, {formatDate(problem.dateSet)}
      </Txt>
      {problem.archivedAt && <Txt kind="strong">This problem has been taken down.</Txt>}
      <Card>
        <Txt kind="heading">Your attempts</Txt>
        {history.length === 0 && <Txt color="muted">You have not logged this one yet.</Txt>}
        {history.map(({ id, data }) => (
          <Txt key={id}>
            {RESULT_LABELS[data.result]}, {data.attempts} {data.attempts === 1 ? 'attempt' : 'attempts'}
          </Txt>
        ))}
      </Card>
    </Screen>
  );
}
