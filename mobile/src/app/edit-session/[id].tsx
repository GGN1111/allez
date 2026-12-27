import { addDays, formatDate, today } from '@allez/core';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Picker } from '../../components/Picker';
import { Button, confirmDelete, ErrorNotice, Field, Screen, Stepper } from '../../components/ui';
import { useLogs, useStore } from '../../db/hooks';
import type { Log } from '../../db/LogStore';
import { gymOptions } from '../../db/options';
import { Gone } from '../../components/Gone';

export default function EditSessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const [session] = useState(() => store.get('sessions', id));
  return session ? <SessionForm session={session} /> : <Gone what="session" />;
}

function SessionForm({ session: { id, data, error } }: { session: Log<'sessions'> }) {
  const store = useStore();
  const [localDate, setLocalDate] = useState(data.localDate);
  const [gymId, setGymId] = useState(data.gymId ?? null);
  const [minutes, setMinutes] = useState(data.durationMinutes?.toString() ?? '');
  const [notes, setNotes] = useState(data.notes ?? '');
  const gyms = useLogs(gymOptions);
  const options = gyms.some((g) => g.value === gymId) ? gyms : [...gyms, { value: gymId, label: 'Closed gym' }];

  function save() {
    const duration = Math.min(Number(minutes), 24 * 60);
    store.update('sessions', id, { localDate, gymId, durationMinutes: duration || null, notes: notes.trim() || null });
    router.back();
  }

  return (
    <Screen>
      <ErrorNotice error={error} />
      <Stepper
        label="Date"
        text={formatDate(localDate)}
        canIncrease={localDate < today()}
        onStep={(by) => setLocalDate(addDays(localDate, by))}
      />
      <Picker label="Gym" options={options} value={gymId} onChange={setGymId} />
      <Field
        label="Duration in minutes"
        value={minutes}
        onChangeText={(text) => setMinutes(text.replace(/\D/g, ''))}
        keyboardType="number-pad"
        maxLength={4}
      />
      <Field label="Notes" value={notes} onChangeText={setNotes} maxLength={2000} multiline />
      <Button label="Save session" onPress={save} />
      <Button
        variant="danger"
        label="Delete session"
        onPress={() =>
          confirmDelete('Delete this session?', 'Its climbs and beta are deleted too, here and on the web.', () => {
            store.delete(id);
            router.dismissTo('/');
          })
        }
      />
    </Screen>
  );
}
