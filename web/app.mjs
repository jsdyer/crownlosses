import { initDebts } from './debts.mjs';
import { $, params, showMethod } from './ui.mjs';
import { initLosses } from './losses.mjs';
import { initClaims } from './claims.mjs';
import { initGame } from './game.mjs';
import { fiscal } from './model.mjs';

const pages = [
  {
    id:'game', address:'game', init:initGame, series:'debt',
    files:['debts.json','game-presets.json'],
    title:$('subject').textContent, period:'2008–09 to 2025–26',
    description:'Can you guess the dollar share from the number of debt cases?',
  },
  {
    id:'loss', address:'losses', init:initLosses, series:'loss',
    files:['records.json','presets.json'],
    description:$('intro').textContent, period:$('coverage').textContent,
  },
  {
    id:'claim', address:'claims', init:initClaims, series:'claim',
    files:['claims.json','claims-presets.json'], period:'2021–22 to 2025–26',
    description:'Which claims did the federal government pay? Switch between rows and dollars to see how a large settlement changes the picture.',
  },
  {
    id:'debt', address:'debt', init:initDebts, series:'debt',
    files:['debts.json'], period:'2008–09 to 2025–26',
    description:'Which debt decisions lead by number of cases? Flip to dollars to see the ranking change and open a category for its approvals.',
  },
];
const tabs = pages.map(page=>$(page.id+'Tab'));
const views = pages.map(page=>$(page.id+'View'));
const cache = new Map();
let active = -1,
  request = 0;
async function load(name) {
  if (cache.has(name)) return cache.get(name);
  const response = await fetch('./' + name, { referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error('Source data unavailable');
  const data = await response.json();
  cache.set(name,data);
  return data;
}
async function select(i, push = false) {
  const page = pages[i];
  if (i === active && page.restore && push) return;
  const ticket = ++request;
  const method = location.hash === '#method';
  if (push) history.pushState(null, '', location.pathname + '#tab='+page.address);
  active = i;
  for (const [n, tab] of tabs.entries()) {
    tab.setAttribute('aria-selected', n === i);
    tab.tabIndex = n === i ? 0 : -1;
    views[n].hidden = true;
  }
  document.body.classList.toggle('playing',page.id==='game');
  $('subject').textContent = page.title || tabs[i].textContent;
  $('coverage').textContent = page.period;
  $('intro').textContent = page.description;
  $('method').open = false;
  $('method').prepend(
    $('method').querySelector('summary'),
    $(page.series+'Method'),
  );
  $('app').hidden = true;
  $('loading').hidden = false;
  $('loading').textContent = 'Loading ' + tabs[i].textContent + '…';
  try {
    if (!page.restore) {
      const [data, presets] = await Promise.all(page.files.map(load));
      if (ticket !== request) return;
      page.edition = data.edition;
      if (page.series==='debt') {
        const years=data.rows.map(r=>r[0]);
        page.period=fiscal(Math.min(...years))+' to '+fiscal(Math.max(...years));
      } else if (page.series==='claim') {
        const years = data.reports.map((r) => r.year);
        page.period=fiscal(Math.min(...years)-1)+' to '+fiscal(Math.max(...years)-1);
      }
      $('coverage').textContent=page.period;
      page.restore = page.init(data, presets);
    } else page.restore(!push);
    $('date').textContent = page.edition;
    views[i].hidden = false;
    $('app').hidden = false;
    $('loading').hidden = true;
    if (method) showMethod();
  } catch (error) {
    if (ticket !== request) return;
    $('loading').textContent =
      'Could not load this series. Choose the tab again to retry or open Sources & method.';
  }
}
function readAddress() {
  const addr = location.hash === '#claims' ? 'claims' : params().get('tab');
  const match = pages.findIndex(p=>p.address===addr);
  // Record links for the original loss explorer have id and line but no tab.
  return select(match>=0 ? match : location.hash ? 1 : 0);
}
for (const [i, tab] of tabs.entries()) {
  tab.onclick = () => select(i, true);
  tab.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length-1 : (i+tabs.length+(e.key==='ArrowRight'?1:-1))%tabs.length;
    tabs[next].focus();
    select(next, true);
  };
}
$('tabs').hidden = false;
// An explicit record jump should put the selected evidence in reach on a phone.
let jump;
for (const [id,target] of [['seeApprovals','debtRank'],['playDecision','guessRange']]) {
  $(id).onclick=e=>{
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) jump=target;
  };
}
window.addEventListener('hashchange', async()=>{
  const dest=jump;
  jump=undefined;
  await readAddress();
  if (dest && $(dest).getClientRects().length) {
    $(dest).focus({preventScroll:true});
    $(dest==='debtRank' ? dest : 'gameCharts').scrollIntoView({block:'start'});
  }
});
readAddress();
