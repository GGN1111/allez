import type { ClimbResult } from '@allez/api-client';
import { HOLD_COLORS, RESULT_LABELS } from '@allez/core';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { GradeChoice } from '../../components/GradeChoice';
import { Button, Choices, confirmDelete, ErrorNotice, Field, Screen, Stepper } from '../../components/ui';
import { useStore } from '../../db/hooks';
import type { Log } from '../../db/LogStore';
import { Gone } from '../../components/Gone';

const RESULTS = (Object.keys(RESULT_LABELS) as ClimbResult[]).map((value) => ({ value, label: RESULT_LABELS[value] }));
const COLORS = Object.keys(HOLD_COLORS).map((value) => ({ value, label: value }));

export default function ClimbScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  // Read once: a sync must not change the form under the user's fingers.
  const [climb] = useState(() => store.get('climbs', id));
  return climb ? <ClimbForm climb={climb} /> : <Gone what="climb" />;
}

function ClimbForm({ climb: { id, data, error } }: { climb: Log<'climbs'> }) {
  const store = useStore();
  const [grade, setGrade] = useState(data.grade);
  const [color, setColor] = useState(data.color ?? null);
  const [result, setResult] = useState(data.result);
  const [attempts, setAttempts] = useState(data.attempts);
  const [notes, setNotes] = useState(data.notes ?? '');
  const isFlash = result === 'Flash';

  function save() {
    store.update('climbs', id, {
      ...data,
      grade,
      color,
      result,
      attempts: isFlash ? 1 : attempts,
      notes: notes.trim() || null,
    });
    router.back();
  }

  return (
    <Screen>
      <ErrorNotice error={error} />
      <GradeChoice value={grade} onChange={setGrade} />
      <Choices label="Result" options={RESULTS} value={result} onChange={setResult} />
      <Stepper
        label="Attempts"
        text={String(isFlash ? 1 : attempts)}
        canDecrease={!isFlash && attempts > 1}
        canIncrease={!isFlash && attempts < 1000}
        onStep={(by) => setAttempts(attempts + by)}
      />
      <Choices
        label="Hold colour"
        holds="colored"
        options={COLORS}
        value={color}
        onChange={(next) => setColor(next === color ? null : next)}
      />
      <Field label="Notes" value={notes} onChangeText={setNotes} maxLength={2000} multiline />
      <Button label="Save climb" onPress={save} />
      <Button
        variant="danger"
        label="Delete climb"
        onPress={() =>
          confirmDelete('Delete this climb?', 'Any beta you uploaded for it is deleted too.', () => {
            store.delete(id);
            router.back();
          })
        }
      />
    </Screen>
  );
}
