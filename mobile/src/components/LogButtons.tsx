import type { ClimbResult } from '@allez/api-client';
import { useState } from 'react';
import { Button, Row, Stepper } from './ui';

/** Logs a climb with one tap. A flash always counts as one attempt. */
export function LogButtons({ onLog }: { onLog: (result: ClimbResult, attempts: number) => void }) {
  const [attempts, setAttempts] = useState(1);
  return (
    <>
      <Stepper
        label="Attempts"
        text={String(attempts)}
        canDecrease={attempts > 1}
        canIncrease={attempts < 1000}
        onStep={(by) => setAttempts(attempts + by)}
      />
      <Row>
        <Button grow label="Flash" disabled={attempts > 1} onPress={() => onLog('Flash', 1)} />
        <Button grow label="Redpoint" onPress={() => onLog('Redpoint', attempts)} />
        <Button grow variant="secondary" label="Project" onPress={() => onLog('Project', attempts)} />
      </Row>
    </>
  );
}
