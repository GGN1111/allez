import type { ClimbResult } from '@allez/api-client';
import { formatDate, formatGrade, RESULT_LABELS } from '@allez/core';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Gone } from '../../components/Gone';
import { GradeChoice } from '../../components/GradeChoice';
import { LogButtons } from '../../components/LogButtons';
import { GradeTag } from '../../components/marks';
import { Picker } from '../../components/Picker';
import { Button, ErrorNotice, Screen, styles, Tile, TileList, Txt } from '../../components/ui';
import { readProblems } from '../../db/catalog';
import { useLogs, useStore } from '../../db/hooks';
import type { LogStore } from '../../db/LogStore';
import { gymName, problemOptions, problemTitle } from '../../db/options';

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const read = useCallback(
    (from: LogStore) => {
      const session = from.get('sessions', id);
      if (!session) return null;
      const problems = session.data.gymId ? readProblems(from, session.data.gymId) : [];
      return {
        ...session,
        gym: gymName(from, session.data.gymId),
        problems,
        options: session.data.gymId ? problemOptions(from, session.data.gymId) : [],
        climbs: from.children('climbs', id).reverse(), // the newest first, next to the logger
      };
    },
    [id],
  );
  const session = useLogs(read);
  const [grade, setGrade] = useState(3);
  const [problemId, setProblemId] = useState<string | null>(null);

  if (!session) return <Gone what="session" />;
  const problem = session.problems.find((p) => p.id === problemId);

  function log(result: ClimbResult, attempts: number) {
    store.create('climbs', {
      sessionId: id,
      problemId: problem?.id ?? null,
      grade: problem?.grade ?? grade,
      color: problem?.color ?? null,
      attempts,
      result,
      notes: null,
    });
    setProblemId(null);
  }

  return (
    <Screen
      title={formatDate(session.data.localDate)}
      band={<Button variant="secondary" label="Edit session" onPress={() => router.push(`/edit-session/${id}`)} />}
      footer={
        <>
          {session.problems.length > 0 && (
            <Picker label="Problem" options={session.options} value={problemId} onChange={setProblemId} />
          )}
          {!problem && <GradeChoice value={grade} onChange={setGrade} />}
          <LogButtons key={session.climbs.length} onLog={log} />
        </>
      }
    >
      <Stack.Screen options={{ title: session.gym }} />
      <ErrorNotice error={session.error} />
      {session.data.notes && <Txt>{session.data.notes}</Txt>}
      {session.climbs.length === 0 && <Txt color="muted">Pick a grade below, then tap how it went.</Txt>}
      <TileList>
        {session.climbs.map(({ id: climbId, data, error }) => {
          const known = session.problems.find((p) => p.id === data.problemId);
          return (
            <Tile key={climbId} onPress={() => router.push(`/climb/${climbId}`)}>
              <GradeTag grade={data.grade} color={data.color} />
              <View style={styles.fill}>
                <Txt kind="strong">{RESULT_LABELS[data.result]}</Txt>
                <Txt color="muted">
                  {data.attempts} {data.attempts === 1 ? 'attempt' : 'attempts'}
                  {known ? `, ${problemTitle(known)}` : ''}
                </Txt>
                {error && <Txt color="danger">{error}</Txt>}
              </View>
            </Tile>
          );
        })}
      </TileList>
      {session.climbs.length > 0 && (
        <Txt color="muted">
          Hardest send:{' '}
          {session.climbs.some((c) => c.data.result !== 'Project')
            ? formatGrade(
                Math.max(...session.climbs.filter((c) => c.data.result !== 'Project').map((c) => c.data.grade)),
              )
            : 'none yet'}
        </Txt>
      )}
    </Screen>
  );
}
