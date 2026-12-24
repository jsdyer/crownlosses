import { initDebts } from './debts.mjs';
import { $, params, showMethod } from './ui.mjs';
import { initLosses } from './losses.mjs';
import { initClaims } from './claims.mjs';
import { fiscal } from './model.mjs';

const tabs = [$('lossTab'), $('claimTab'), $('debtTab')];
const views = [$('lossView'), $('claimView'), $('debtView')];
const descriptions = [
  $('intro').textContent,
  'Which claims did the federal government pay? Switch between rows and dollars to see how a large settlement changes the picture.',
  'Which debt decisions lead by number of cases? Flip to dollars to see the ranking change and open a category for its approvals.',
];
const periods = [$('coverage').textContent, '2021–22 to 2025–26', '2008–09 to 2025–26'];
const files = [
  ['records.json', 'presets.json'],
  ['claims.json', 'claims-presets.json'],
  ['debts.json'],
];
const editions = [],
  restore = [];
let active = -1,
  request = 0;
async function load(name) {
  const response = await fetch('./' + name, { referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error('Source data unavailable');
  return response.json();
}
async function select(i, push = false) {
  if (i === active && restore[i] && push) return;
  const ticket = ++request;
  const method = location.hash === '#method';
  if (push)
    history.pushState(
      null,
      '',
      location.pathname + ['#tab=losses','#tab=claims','#tab=debt'][i],
    );
  active = i;
  for (const [n, tab] of tabs.entries()) {
    tab.setAttribute('aria-selected', n === i);
    tab.tabIndex = n === i ? 0 : -1;
    views[n].hidden = true;
  }
  $('subject').textContent = tabs[i].textContent;
  $('coverage').textContent = periods[i];
  $('intro').textContent = descriptions[i];
  $('method').open = false;
  $('method').prepend(
    $('method').querySelector('summary'),
    $(['lossMethod','claimMethod','debtMethod'][i]),
  );
  $('app').hidden = true;
  $('loading').hidden = false;
  $('loading').textContent = 'Loading ' + tabs[i].textContent + '…';
  try {
    if (!restore[i]) {
      const [data, presets] = await Promise.all(files[i].map(load));
      if (ticket !== request) return;
      editions[i] = data.edition;
      if (i===2) {
        const years=data.rows.map(r=>r[0]);
        periods[2]=fiscal(Math.min(...years))+' to '+fiscal(Math.max(...years));
        $('coverage').textContent=periods[2];
      } else if (i===1) {
        const years = data.reports.map((r) => r.year);
        periods[1] =
          fiscal(Math.min(...years) - 1) +
          ' to ' +
          fiscal(Math.max(...years) - 1);
        $('coverage').textContent = periods[1];
      }
      restore[i] = [initLosses, initClaims, initDebts][i](data, presets);
    } else restore[i](!push);
    $('date').textContent = editions[i];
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
  select(
    params().get('tab') === 'debt' ? 2 : location.hash === '#claims' || params().get('tab') === 'claims' ? 1 : 0,
  );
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
window.addEventListener('hashchange', readAddress);
readAddress();
