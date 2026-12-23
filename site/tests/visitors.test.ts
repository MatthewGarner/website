import test from 'node:test';
import assert from 'node:assert/strict';
import { visitorsIn } from '../src/scripts/lakeside/visitors';

const names = (season: Parameters<typeof visitorsIn>[0], date: string) => visitorsIn(season, new Date(`${date}T12:00:00`)).map(({ name }) => name);

test('the lake shows the birds that are in Britain that week', () => {
  assert.deepEqual(names('Winter', '2026-12-23'), ['Redwings', 'Fieldfares']);
  assert.deepEqual(names('Spring', '2026-05-10'), ['Swallows', 'Sand Martins', 'House Martins']);
  assert.ok(names('Summer', '2026-06-25').includes('Swifts'));
  assert.ok(!names('Autumn', '2026-09-10').includes('Swifts'), 'Swifts have gone by September');
});

test('a season the reader turns to shows its own birds, whatever the date', () => {
  assert.ok(names('Summer', '2026-12-23').includes('Swallows'));
  assert.deepEqual(names('Winter', '2026-07-01'), ['Redwings', 'Fieldfares']);
});

test('every week of the year has an answer, including the last day of a leap year', () => {
  for (let day = 0; day < 366; day++) {
    const date = new Date(2028, 0, 1 + day, 12), season = (['Winter', 'Spring', 'Summer', 'Autumn'] as const)[Math.floor(((date.getMonth() + 1) % 12) / 3)];
    for (const { year } of visitorsIn(season, date)) assert.equal(year.length, 52);
  }
});
