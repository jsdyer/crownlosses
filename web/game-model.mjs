import {kinds, rankDebts} from './debt-model.mjs';

// Keep the signed approval amounts together all the way through division.
// These are file-wide shares of cases and dollars, never sums across years.
export function roundFor(rows, year, code) {
  if (!Object.hasOwn(kinds, code)) return null;
  const groups = [0,1].map(unit => rankDebts(rows,year,unit));
  const [cases, money] = groups.map(ordered => {
    const total = ordered.reduce((n,g) => n+g.value,0);
    const group = ordered.find(g => g.code === code);
    // An unlisted category is unknown. Future years with negative group
    // totals still belong in the signed rankings but cannot fill 100 marks.
    if (!group.records.length || !Number.isSafeInteger(total) || total<=0 ||
        ordered.some(g => g.value < 0 || !Number.isSafeInteger(g.value))) return null;
    return {value:group.value,total,share:100*group.value/total,first:group.records[0]};
  });
  if (!cases || !money) return null;
  const [,,agency,,,line,m,,p,,g]=cases.first;
  const quantity=m+p+g;
  const largest={agency,line,quantity,
    share:cases.value>0 && quantity>=0 && quantity<=cases.value ? 100*quantity/cases.value : null};
  return {year,code,cases,money,largest};
}

// Feature configured challenges first, then include every available pair.
export function gameDeck(rows, presets) {
  const byYear = new Map();
  for (const row of rows) {
    if (!byYear.has(row[0])) byYear.set(row[0],[]);
    byYear.get(row[0]).push(row);
  }
  const rounds = new Map();
  for (const year of [...byYear.keys()].sort((a,b)=>b-a)) {
    for (const code of Object.keys(kinds)) {
      const round = roundFor(byYear.get(year),year,code);
      if (round) rounds.set(year+code,round);
    }
  }
  const favourites = presets.map(([year,code]) => rounds.get(String(year)+code)).filter(Boolean);
  return [...new Set([...favourites,...rounds.values()])];
}

export function gamePick(deck, params) {
  const chosen = deck.find(r=>r.year === Number(params.get('year')) && r.code === params.get('kind'));
  return {round:chosen ?? deck[0], answered:Boolean(chosen && params.get('view')==='answer')};
}

export function resultText(value, money=false) {
  const unit = n => money ? '$'+n : n+'%';
  if (value>0 && value<.005) return '<'+unit('0.01');
  if (value<100 && value>=99.995) return '>'+unit('99.99');
  return unit(value.toFixed(2));
}

export function assess(round, guess) {
  if (!Number.isInteger(guess) || guess<0 || guess>100) return null;
  return guess - Math.round(round.money.share);
}
