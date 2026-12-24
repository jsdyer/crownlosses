import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rankDebts } from '../web/debt-model.mjs';
test('Reconcile all three approvals and rank by signed amount',()=>{
  const {rows}=JSON.parse(readFileSync('web/debts.json'));
  assert.equal(rankDebts(rows,2025,0)[0].value,7830198);
  assert.equal(rankDebts(rows,2025,1)[0].value,10857812010);
  assert.equal(rankDebts([...rows,[2027,'A','D','Act','',1,2,7,7,-5,8,1]],2027,1)[0].value,3);
});
