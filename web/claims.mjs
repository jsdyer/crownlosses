import {
  $,
  el,
  count,
  cash,
  action,
  route,
  params,
  share,
  options,
} from './ui.mjs';
import { fiscal } from './model.mjs';
import { summarize, departments, rowRanges } from './claim-model.mjs';

function rowLabel(n) {
  return count(n) + (n === 1 ? ' row' : ' rows');
}
function entry(group, metric, scale) {
  const details = el('details', 'claim');
  const head = el('summary'),
    label = el('div', 'row');
  const value = group[metric],
    money = metric === 'amount';
  label.append(
    el('b', '', group.name),
    el('strong', '', money ? cash(group.amount) : rowLabel(group.rows)),
  );
  const line = el('div', 'stripe'),
    fill = el('i', value < 0 ? 'negative' : '');
  fill.style.width = (100 * Math.abs(value)) / scale + '%';
  line.setAttribute('aria-hidden', 'true');
  line.append(fill);
  head.append(
    label,
    line,
    el(
      'small',
      '',
      (money ? rowLabel(group.rows) : cash(group.amount)) +
        ' · ' +
        group.items.length +
        (group.items.length === 1 ? ' department' : ' departments') +
        ' · See CSV rows',
    ),
  );
  details.append(head);
  details.ontoggle = () => {
    if (!details.open || details.children.length > 1) return;
    for (const item of group.items) {
      const p = el('div', 'evidence');
      p.append(
        el('b', '', item.name),
        el('span', '', cash(item.amount) + ' · ' + rowLabel(item.rows)),
        el(
          'small',
          '',
          (item.rows === 1 ? 'CSV row ' : 'CSV rows ') + rowRanges(item.lines),
        ),
      );
      details.append(p);
    }
  };
  return details;
}
export function initClaims(data, presets) {
  const reports = [...data.reports].sort((a, b) => b.year - a.year);
  const y = $('cy'),
    d = $('cd'),
    q = $('cq'),
    step = 7;
  let limit = step,
    report,
    metric = 'rows';
  options(
    y,
    reports.map((r) => [r.year, fiscal(r.year - 1)]),
  );
  function year(department) {
    report = reports.find((r) => r.year === Number(y.value)) || reports[0];
    y.value = report.year;
    const names = departments(report);
    options(d, [['', 'All departments'], ...names.map((n) => [n, n])]);
    d.value = names.includes(department) ? department : '';
    $('annual').href = report.url;
    $('annual').textContent = 'Open ' + fiscal(report.year - 1) + ' CSV ↗';
  }
  function updateAddress() {
    route({
      tab: 'claims',
      year: report.year,
      by: metric,
      ...(d.value ? { dept: d.value } : {}),
      ...(q.value ? { q: q.value } : {}),
    });
  }
  function draw(reset = true) {
    if (reset) limit = step;
    const result = summarize(report, q.value, d.value, metric);
    const { ranked, rows, amount, scale } = result;
    $('rows').setAttribute('aria-pressed', metric === 'rows');
    $('dollars').setAttribute('aria-pressed', metric === 'amount');
    for (const b of $('examples').children)
      b.setAttribute('aria-pressed', b.dataset.query === q.value);
    $('claimStamp').textContent =
      fiscal(report.year - 1) + ' · ' + (d.value || 'All departments');
    $('csum').textContent = rows
      ? rowLabel(rows) +
        ' · ' +
        cash(amount) +
        ' CAD · ' +
        count(ranked.length) +
        (ranked.length === 1 ? ' description' : ' descriptions')
      : 'No match for these filters. Try another year, a shorter description or Clear filters.';
    const first = ranked[0];
    $('compare').hidden = !first;
    if (first) {
      $('compare').textContent =
        metric === 'rows'
          ? 'The first group has ' +
            rowLabel(first.rows) +
            ' totalling ' +
            cash(first.amount) +
            '. Switch to Dollars to rank by the amount paid.'
          : 'The highest total of ' +
            cash(first.amount) +
            ' comes from ' +
            rowLabel(first.rows) +
            '. Switch to Payment rows to compare how often descriptions appear.';
    }
    $('claimHint').hidden = !rows;
    $('ranks').replaceChildren(
      ...ranked.slice(0, limit).map((r) => entry(r, metric, scale)),
    );
    $('moreClaims').hidden = ranked.length <= limit;
    $('moreClaims').textContent =
      'Show ' + Math.min(step, Math.max(0, ranked.length - limit)) + ' more';
    updateAddress();
  }
  for (const [name, term] of presets) {
    const b = action(name, () => {
      q.value = term === q.value ? '' : term;
      draw();
    });
    b.dataset.query = term;
    $('examples').append(b);
  }
  $('rows').onclick = () => {
    metric = 'rows';
    draw();
  };
  $('dollars').onclick = () => {
    metric = 'amount';
    draw();
  };
  $('cclear').onclick = () => {
    d.value = '';
    q.value = '';
    draw();
  };
  $('moreClaims').onclick = () => {
    const start = limit;
    limit += step;
    const { ranked, scale } = summarize(report, q.value, d.value, metric);
    $('ranks').append(
      ...ranked.slice(start, limit).map((r) => entry(r, metric, scale)),
    );
    $('moreClaims').hidden = limit >= ranked.length;
    $('moreClaims').textContent =
      'Show ' + Math.min(step, Math.max(0, ranked.length - limit)) + ' more';
    $('ranks').children[start]?.querySelector('summary').focus();
  };
  y.onchange = () => {
    year(d.value);
    draw();
  };
  d.onchange = q.oninput = () => draw();
  share($('shareClaims'));
  function restore(address) {
    if (!address) {
      updateAddress();
      return;
    }
    const p = params();
    y.value = p.get('year') || reports[0].year;
    year(p.get('dept'));
    q.value = p.get('q') || '';
    metric = p.get('by') === 'amount' ? 'amount' : 'rows';
    draw();
  }
  restore(true);
  return restore;
}
