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
