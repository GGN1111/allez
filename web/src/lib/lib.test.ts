import { ApiError } from '@allez/api-client';
import {
  addDays,
  errorMessages,
  formatGrade,
  holdInk,
  platesFor,
  startOfWeek,
  toDateString,
  weeksAgo,
} from '@allez/core';
import { describe, expect, it } from 'vitest';
import { completePyramid } from '../features/dashboard/charts';
import { formNumber, formOptional } from './forms';
import { checkFile } from './upload';

describe('dates', () => {
  it('uses the local calendar day, even just after midnight', () => {
    expect(toDateString(new Date(2027, 0, 4, 0, 5))).toBe('2027-01-04');
    expect(toDateString(new Date(2027, 0, 4, 23, 55))).toBe('2027-01-04');
  });

  it('starts weeks on Monday', () => {
    expect(startOfWeek('2027-01-04')).toBe('2027-01-04');
    expect(startOfWeek('2027-01-10')).toBe('2027-01-04');
    expect(startOfWeek('2027-01-03')).toBe('2026-12-28');
  });

  it('crosses months, years and clock changes', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(weeksAgo(4, '2027-01-06')).toBe('2026-12-14');
  });
});

it('formats grades', () => {
  expect([-1, 0, 17].map(formatGrade)).toEqual(['VB', 'V0', 'V17']);
});

it('writes on holds in the colour that can be read', () => {
  expect(['Yellow', 'White', 'Pink', 'Orange'].map(holdInk)).toEqual(Array(4).fill('#10211b'));
  expect(['Red', 'Blue', 'Purple', 'Black', 'Green'].map(holdInk)).toEqual(Array(5).fill('#ffffff'));
});

it('loads a weight with the fewest plates', () => {
  const load = (kg: number) => platesFor(kg).map((plate) => plate.kg);
  expect(load(47.5)).toEqual([25, 20, 2.5]);
  expect(load(3.75)).toEqual([2.5, 1.25]);
  expect(load(0.5)).toEqual([]);
  expect(load(1000)).toHaveLength(8);
});

it('shows missing grades in the pyramid, hardest first', () => {
  const rows = completePyramid([
    { grade: 5, flashes: 0, redpoints: 2 },
    { grade: 3, flashes: 1, redpoints: 1 },
  ]);
  expect(rows.map((r) => [r.grade, r.total])).toEqual([
    ['V5', 2],
    ['V4', 0],
    ['V3', 2],
  ]);
  expect(completePyramid([])).toEqual([]);
});

it('turns empty optional fields into null, and keeps zero', () => {
  const form = new FormData();
  form.set('notes', '  ');
  form.set('weight', '0');
  expect(formOptional(form, 'notes')).toBeNull();
  expect(formNumber(form, 'reps')).toBeNull();
  expect(formNumber(form, 'weight')).toBe(0);
});

it('checks files before uploading', () => {
  const MB = 1024 * 1024;
  expect(checkFile({ type: 'video/mp4', size: 100 * MB })).toBeNull();
  expect(checkFile({ type: 'image/jpeg', size: 10 * MB + 1 })).toContain('10 MB');
  expect(checkFile({ type: 'image/svg+xml', size: 10 })).toContain('JPEG');
  expect(checkFile({ type: 'image/png', size: 0 })).toContain('empty');
});

describe('error messages', () => {
  it('lists every validation message', () => {
    const error = new ApiError(400, { title: 'Invalid', errors: { email: ['Bad email.'], password: ['Too short.'] } });
    expect(errorMessages(error)).toEqual(['Bad email.', 'Too short.']);
  });

  it('explains server and network failures in plain words', () => {
    expect(errorMessages(new ApiError(500, { detail: 'internal' }))[0]).toContain('on the server');
    expect(errorMessages(new ApiError(429, {}))[0]).toContain('Wait a minute');
    expect(errorMessages(new TypeError('Failed to fetch'))[0]).toContain('cannot be reached');
    expect(errorMessages(new ApiError(404, { detail: 'Session not found.' }))).toEqual(['Session not found.']);
  });
});
