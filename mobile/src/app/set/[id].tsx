import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { SetForm } from '../../components/SetForm';
import { Button, confirmDelete, ErrorNotice, Screen } from '../../components/ui';
import { readExercises } from '../../db/catalog';
import { useLogs, useStore } from '../../db/hooks';
import { Gone } from '../../components/Gone';

export default function SetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const exercises = useLogs(readExercises);
  const [set] = useState(() => store.get('workoutSets', id));
  if (!set) return <Gone what="set" />;

  return (
    <Screen>
      <ErrorNotice error={set.error} />
      <SetForm
        exercises={exercises}
        initial={set.data}
        submit="Save set"
        onSubmit={(values) => {
          store.update('workoutSets', id, { ...set.data, ...values });
          router.back();
        }}
      />
      <Button
        variant="danger"
        label="Delete set"
        onPress={() =>
          confirmDelete('Delete this set?', 'This cannot be undone.', () => {
            store.delete(id);
            router.back();
          })
        }
      />
    </Screen>
  );
}
