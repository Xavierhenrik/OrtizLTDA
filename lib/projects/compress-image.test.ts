import { expect, it } from 'vitest';
import { fitWithin } from './compress-image';

it.each([
  ['paisagem', [4000, 3000], { width: 2000, height: 1500 }],
  ['retrato', [3000, 4000], { width: 1500, height: 2000 }],
  ['pequena, sem ampliar', [800, 600], { width: 800, height: 600 }],
])('fitWithin preserva a proporção: %s', (_, [width, height], expected) => {
  expect(fitWithin(width, height, 2000)).toEqual(expected);
});
