import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const data = JSON.parse(
  readFileSync(new URL('../web/records.json', import.meta.url), 'utf8'),
);

import { unpack, series, matches, fraction } from '../web/model.mjs';
const rows = unpack(data);
test('original and follow-ups stay separate', () => {
  const r = rows.find((r) => r.id === '2011-0090');
  assert.equal(r.total, 2850554);
  assert.equal(r.got, 1892096);
  assert.equal(fraction(r), 1892096 / 2850554);
  assert.equal(series(rows, r).group.at(-2).got, 1892090);
  assert.equal(matches(rows, { q: '', year: '2025', kind: 'new' }).length, 517);
  assert.equal(
    matches(rows, { q: '', year: '2025', kind: 'update' }).length,
    456,
  );
});
test('ambiguous, missing and incomplete reports', () => {
  assert.match(
    series(
      rows,
      rows.find((r) => r.id === '2024-0002'),
    ).warning,
    /overlapping/,
  );
  assert.ok(series([{ id: 'x', prior: 2000 }], { id: 'x' }).warning);
  assert.equal(fraction({ total: 10, got: 8, lost: null, due: 2 }), null);
  assert.equal(fraction({ total: 10, got: 8, lost: 1, due: 2 }), null);
  assert.equal(fraction({ total: 0, got: 0, lost: 0, due: 0 }), null);
});
test('extra department is searchable', () =>
  assert.equal(
    matches([...rows, { key: 'new-example' }], { q: 'NEW-EXAMPLE' }).length,
    1,
  ));

import { summarize, departments, rowRanges } from '../web/claim-model.mjs';
const reports = JSON.parse(
  readFileSync(new URL('../web/claims.json', import.meta.url)),
).reports;
test('the most frequent description and the highest total differ', () => {
  const report = reports.find((r) => r.year === 2026);
  const all = summarize(report);
  assert.deepEqual(
    [all.rows, all.amount, all.ranked.length],
    [1144, 1091533964, 57],
  );
  assert.deepEqual([all.ranked[0].rows, all.ranked[0].amount], [417, 1356730]);
  const top = summarize(report, '', '', 'amount').ranked[0];
  assert.deepEqual([top.rows, top.amount], [2, 386112000]);
  const vehicles = summarize(report, 'VEHICLE');
  assert.deepEqual([vehicles.rows, vehicles.amount], [218, 2509193]);
  assert.equal(
    summarize(
      reports.find((r) => r.year === 2024),
      '',
      'No department listed',
    ).rows,
    182,
  );
});
test('new departments, negative adjustments and discontinuous CSV rows', () => {
  const r = {
    data: [
      ['Other', 'New claim', 1, 5, [3]],
      ['Another', 'New claim', 1, -8, [2]],
    ],
  };
  assert.deepEqual(departments(r), ['Another', 'Other']);
  assert.equal(summarize(r, 'claim new').ranked[0].amount, -3);
  assert.equal(summarize(r, '', 'Another', 'amount').scale, 8);
  assert.equal(summarize(r, 'noise').ranked.length, 0);
  assert.equal(rowRanges([2, 3, 4, 8, 10, 11]), '2–4, 8, 10–11');
});
