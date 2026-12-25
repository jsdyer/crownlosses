import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gameDeck, gamePick, roundFor, resultText, assess} from '../web/game-model.mjs';

const read=file=>JSON.parse(readFileSync('web/'+file+'.json'));
const {rows}=read('debts');
const presets=read('game-presets');
const deck=gameDeck(rows,presets);

test('Federal remissions in 2025–26 use distinct denominators for cases and amounts',()=>{
  const round=deck[0];
  assert.equal(round.year,2025);
  assert.equal(round.code,'C');
  assert.equal(round.cases.value,7830198);
  assert.equal(round.cases.total,10647740);
  assert.equal(round.money.value,110989528);
  assert.equal(round.money.total,12694094980);
  assert.equal(resultText(round.cases.share),'73.54%');
  assert.equal(resultText(round.money.share,true),'$0.87');
  assert.equal(round.largest.quantity,7463799);
  assert.equal(round.largest.line,1475);
  assert.equal(resultText(round.largest.share),'95.32%');
});

test('Every existing pair is playable, and the shares exhaust each full fiscal year',()=>{
  const all=new Set(rows.map(([y,c])=>y+c));
  assert.equal(deck.length,all.size);
  assert.deepEqual(new Set(deck.map(r=>r.year+r.code)),all);
  for(const year of new Set(rows.map(r=>r[0]))) {
    for(const key of ['cases','money']) {
      const sub=deck.filter(r=>r.year===year);
      const total=sub.reduce((s,r)=>s+r[key].share,0);
      assert.ok(Math.abs(total-100)<1e-8);
      assert.equal(sub[0][key].total,sub.reduce((s,r)=>s+r[key].value,0));
    }
  }
});

test('Support configured and extra years, keep adjustments, omit invalid shares',()=>{
  const extra=[
    [2028,'A','One','Act','',5001,3,14,0,-2,1,8],
    [2028,'B','Two','Act','',5002,4,60,0,0,2,20],
  ];
  const larger=gameDeck([...extra,...rows],[[2028,'B'],...presets,[2028,'B'],[2028,'D']]);
  assert.equal(larger.length,deck.length+2);
  assert.equal(larger[0].money.share,80);
  assert.equal(larger[0].cases.share,60);
  assert.equal(roundFor(extra,2028,'D'),null);
  assert.equal(roundFor(extra,2028,'__proto__'),null);
  const zero=[2028,'D','Third','Act','',5003,0,0,0,0,0,0];
  assert.equal(roundFor([zero],2028,'D'),null);
  assert.equal(roundFor([zero,...extra],2028,'D').largest.share,null);
  zero[7]=-1;
  assert.equal(roundFor([zero,...extra],2028,'A'),null);
});

test('Answer routes are deterministic and drop invalid year and category pairs',()=>{
  const r=gamePick(deck,new URLSearchParams('year=2008&kind=D&view=answer'));
  assert.ok(r.answered);
  assert.equal(r.round.code,'D');
  assert.equal(resultText(r.round.money.share,true),'<$0.01');
  for(const params of ['','year=2090&kind=A&view=answer','year=2025&kind=wrong&view=answer']) {
    const fallback=gamePick(deck,new URLSearchParams(params));
    assert.equal(fallback.round,deck[0]);
    assert.ok(!fallback.answered);
  }
});

test('A correct guess requires the nearest whole dollar. Skipping is different from guessing zero.',()=>{
  assert.equal(assess(deck[0],1),0);
  assert.equal(assess(deck[0],0),-1);
  assert.equal(assess(deck[0],100),99);
  for(const input of [-1,101,1.5,null,undefined,NaN,'']) assert.equal(assess(deck[0],input),null);
  assert.equal(resultText(0,true),'$0.00');
  assert.equal(resultText(99.999,true),'>$99.99');
});
