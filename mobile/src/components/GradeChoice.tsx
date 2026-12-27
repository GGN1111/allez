import { formatGrade, GRADES } from '@allez/core';
import { Choices } from './ui';

const OPTIONS = GRADES.map((grade) => ({ value: grade, label: formatGrade(grade) }));

export const GradeChoice = ({ value, onChange }: { value: number; onChange: (grade: number) => void }) => (
  <Choices label="Grade" options={OPTIONS} value={value} onChange={onChange} scroll holds />
);
