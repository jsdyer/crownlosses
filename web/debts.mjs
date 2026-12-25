import { $, el, count, cash, params, route, share, action, options, link } from './ui.mjs';
import { fiscal } from './model.mjs';
import { kinds, rankDebts } from './debt-model.mjs';

export function initDebts(data) {
  const years = [...new Set(data.rows.map(r => r[0]))].sort((a,b) => b-a);
  const pick = $('debtYear'), chart = $('debtRank'), detail = $('debtDetail');
  const unitButtons = [$('debtCases'), $('debtCash')];
  options(pick, years.map(y => [y, fiscal(y)]));
  share($('shareDebt'));
  $('debtSource').append(link(data.file,'Public Accounts CSV'));
  let code, unit;
  function draw(focus=false) {
    unitButtons.forEach((b,i) => b.setAttribute('aria-pressed', i===unit));
    const groups = rankDebts(data.rows,+pick.value,unit);
    if (!groups.some(g => g.code === code)) code = groups[0].code;
    const maximum = Math.max(1, ...groups.map(g => Math.abs(g.value)));
    chart.replaceChildren();
    groups.forEach(({code:id, value,records},i) => {
      const button = action('',() => {code=id; draw(true);},'decision');
      const active = code === id;
      button.setAttribute('aria-pressed', active);
      const bar = el('span','debtBar');
      bar.style.setProperty('--amount', Math.abs(value)/maximum);
      button.append(el('span','seal', i+1),el('strong','',kinds[id][0]),
        el('span','',records.length ? (unit ? cash : count)(value) : 'Unlisted'),bar);
      chart.append(button);
      if (focus && active) button.focus({preventScroll:true});
    });
    const {records} = groups.find(g => g.code===code);
    $('debtExplain').textContent = kinds[code][0]+' · '+fiscal(+pick.value)+' · '+records.length+' source rows. '+kinds[code][1];
    detail.replaceChildren();
    detail.scrollTop=0;
    for (const [, ,dept,law,vote,row,...numbers] of records) {
      const card=el('article','debtRow');
      card.append(el('strong','',dept),el('span','note',law+' · CSV row '+row+(vote ? ' · Vote or Act '+vote : '')));
      ['Ministerial','Parliament','Governor in Council'].forEach((name,i) => {
        const cell=el('div','');
        cell.append(el('strong','',name),el('span','',count(numbers[i*2])+' cases'),el('span','',cash(numbers[i*2+1])));
        card.append(cell);
      });
      detail.append(card);
    }
    $('playDecision').href='#tab=game&year='+pick.value+'&kind='+code+'&view=play';
    route({tab:'debt',year:pick.value,by:unit?'dollars':'cases',kind:code});
  }
  function restore(read=true) {
    if(read) {
      const p=params();
      pick.value=years.includes(+p.get('year')) ? p.get('year') : years[0];
      unit=Number(p.get('by')==='dollars');
      code=p.get('kind');
    }
    draw();
  }
  pick.onchange=() => draw();
  unitButtons.forEach((b,i) => b.onclick=() => {unit=i; code=null; draw();});
  restore();
  return restore;
}
