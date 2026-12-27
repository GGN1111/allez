import type { ExerciseDto, WorkoutSetData } from '@allez/api-client';
import { useState } from 'react';
import { View } from 'react-native';
import { Picker } from './Picker';
import { Button, Field, Row, styles } from './ui';

type Values = Omit<WorkoutSetData, 'workoutId' | 'position'>;

const digits = (text: string) => text.replace(/\D/g, '');
/** Accepts a comma too: number pads show it in many countries. */
const decimal = (text: string) => text.replace(',', '.').replace(/[^\d.]/g, '');
const number = (text: string) => (text === '' || Number.isNaN(Number(text)) ? null : Number(text));

/** Keeps its values after saving, because the next set is usually the same. */
export function SetForm({
  exercises,
  initial,
  submit,
  onSubmit,
}: {
  exercises: ExerciseDto[];
  initial?: Values;
  submit: string;
  onSubmit: (values: Values) => void;
}) {
  const [exerciseId, setExerciseId] = useState(initial?.exerciseId ?? null);
  const [reps, setReps] = useState(initial?.reps?.toString() ?? '');
  const [weight, setWeight] = useState(initial?.weightKg?.toString() ?? '');
  const [seconds, setSeconds] = useState(initial?.durationSeconds?.toString() ?? '');
  const [rpe, setRpe] = useState(initial?.rpe?.toString() ?? '');

  // Show only what makes sense for the exercise.
  const tracking = exercises.find((e) => e.id === exerciseId)?.trackingType;
  const isTimed = tracking === 'Duration' || tracking === 'WeightAndDuration';
  const isWeighted = tracking === 'WeightAndReps' || tracking === 'WeightAndDuration';
  const amount = number(isTimed ? seconds : reps);
  const effort = number(rpe);
  const valid = amount !== null && amount > 0 && (effort === null || (effort >= 1 && effort <= 10));

  function save() {
    if (!exerciseId || !valid) return;
    onSubmit({
      exerciseId,
      reps: isTimed ? null : amount,
      durationSeconds: isTimed ? amount : null,
      weightKg: isWeighted ? number(weight) : null,
      rpe: effort,
    });
  }

  return (
    <>
      <Picker
        label="Exercise"
        options={exercises.map((e) => ({ value: e.id, label: e.name, detail: e.category }))}
        value={exerciseId}
        onChange={setExerciseId}
      />
      {tracking && (
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={styles.fill}>
            {isTimed ? (
              <Field
                label="Seconds"
                value={seconds}
                onChangeText={(t) => setSeconds(digits(t))}
                keyboardType="number-pad"
                maxLength={5}
              />
            ) : (
              <Field
                label="Reps"
                value={reps}
                onChangeText={(t) => setReps(digits(t))}
                keyboardType="number-pad"
                maxLength={3}
              />
            )}
          </View>
          {isWeighted && (
            <View style={styles.fill}>
              <Field
                label="Kilograms"
                value={weight}
                onChangeText={(t) => setWeight(decimal(t))}
                keyboardType="decimal-pad"
                maxLength={6}
              />
            </View>
          )}
          <View style={styles.fill}>
            <Field
              label="RPE 1 to 10"
              value={rpe}
              onChangeText={(t) => setRpe(decimal(t))}
              keyboardType="decimal-pad"
              maxLength={3}
            />
          </View>
        </Row>
      )}
      <Button label={submit} disabled={!tracking || !valid} onPress={save} />
    </>
  );
}
