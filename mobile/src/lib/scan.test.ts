import { expect, it } from 'vitest';
import { parseProblemCode } from './scan';

it.each([
  ['https://allez.example.com/p/3UXS3RAH', '3UXS3RAH'],
  ['http://localhost:3000/p/3UXS3RAH?x=1', '3UXS3RAH'],
  [' 3uxs3rah ', '3UXS3RAH'],
  ['https://example.com/menu', null],
  ['https://example.com/p/3UXS3RAH/edit', null],
  ['3UXS3RA', null],
  ['10ILO234', null],
])('reads %s as %s', (text, code) => {
  expect(parseProblemCode(text)).toBe(code);
});
