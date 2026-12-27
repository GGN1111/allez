import { addDays, formatDate, today } from '@allez/core';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, confirmDelete, ErrorNotice, Field, Screen, Stepper } from '../../components/ui';
import { useStore } from '../../db/hooks';
import type { Log } from '../../db/LogStore';
import { Gone } from '../../components/Gone';

export default function EditWorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const [workout] = useState(() => store.get('workouts', id));
  return workout ? <WorkoutForm workout={workout} /> : <Gone what="workout" />;
}

function WorkoutForm({ workout: { id, data, error } }: { workout: Log<'workouts'> }) {
  const store = useStore();
  const [localDate, setLocalDate] = useState(data.localDate);
  const [title, setTitle] = useState(data.title ?? '');
  const [notes, setNotes] = useState(data.notes ?? '');

  function save() {
    store.update('workouts', id, { localDate, title: title.trim() || null, notes: notes.trim() || null });
    router.back();
  }

  return (
    <Screen>
      <ErrorNotice error={error} />
      <Field label="Title" value={title} onChangeText={setTitle} maxLength={100} placeholder="Pull day" />
      <Stepper
        label="Date"
        text={formatDate(localDate)}
        canIncrease={localDate < today()}
        onStep={(by) => setLocalDate(addDays(localDate, by))}
      />
      <Field label="Notes" value={notes} onChangeText={setNotes} maxLength={2000} multiline />
      <Button label="Save workout" onPress={save} />
      <Button
        variant="danger"
        label="Delete workout"
        onPress={() =>
          confirmDelete('Delete this workout?', 'Its sets are deleted too, here and on the web.', () => {
            store.delete(id);
            router.dismissTo('/train');
          })
        }
      />
    </Screen>
  );
}
