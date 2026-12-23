import {
  $,
  el,
  link,
  count,
  cash,
  action,
  route,
  params,
  share,
} from './ui.mjs';
import { unpack, series, fraction, matches, fiscal } from './model.mjs';
export function initLosses(data, presets) {
  const rows = unpack(data),
    perPage = 6,
    fields = ['find', 'kind', 'year', 'type'];
  let filtered = rows,
    page = 0,
    current;
  $('year').add(new Option('All years', ''));
  for (const y of new Set(rows.map((r) => r.year)))
    $('year').add(new Option(fiscal(y), y));
  function reset() {
    fields.forEach((id) => ($(id).value = ''));
    filtered = rows;
    page = 0;
  }
  function open(r, scroll = false) {
    current = r;
    if (!filtered.includes(r)) reset();
    page = Math.floor(filtered.indexOf(r) / perPage);
    route({ id: r.id, line: r.line });
    list();
    show(r);
    if (scroll && window.matchMedia('(max-width:860px)').matches) {
      $('paper').focus({ preventScroll: true });
      $('paper').scrollIntoView();
    }
  }
  function list() {
    $('list').replaceChildren();
    for (const r of filtered.slice(page * perPage, (page + 1) * perPage)) {
      const b = action(r.name, () => open(r, true), 'entry');
      b.setAttribute('aria-pressed', current === r);
      b.append(
        el(
          'small',
          '',
          fiscal(r.year) +
            ' · ' +
            cash(r.total) +
            ' · ' +
            (r.prior ? 'Update' : 'Original'),
        ),
        el('small', '', r.agency),
      );
      $('list').append(b);
    }
    $('prev').disabled = page === 0;
    $('next').disabled = (page + 1) * perPage >= filtered.length;
    $('page').textContent = filtered.length
      ? page + 1 + ' / ' + count(Math.ceil(filtered.length / perPage))
      : '—';
    $('total').textContent = count(filtered.length) + ' report rows';
    $('list').scrollTop = 0;
    for (const b of $('cases').children)
      b.setAttribute('aria-pressed', current?.id === b.dataset.id);
  }
  function show(r) {
    $('stamp').textContent =
      fiscal(r.year) + (r.prior ? ' update' : ' original');
    $('id').textContent = 'Loss ID ' + r.id;
    $('name').textContent = r.name;
    $('agency').textContent = r.agency;
    $('context').textContent =
      (r.cases == null
        ? 'Count unavailable'
        : count(r.cases) + ' reported ' + (r.cases === 1 ? 'loss' : 'losses')) +
      (r.prior ? ' · Originally reported in ' + fiscal(r.prior) : '');
    const f = $('figure'),
      h = $('history'),
      m = $('metadata'),
      rate = fraction(r);
    f.replaceChildren(
      el('div', 'kicker', 'Reported loss · CAD'),
      el('h3', '', cash(r.total)),
    );
    const amounts = [r.got, r.lost, r.due],
      labels = ['Recovered', 'Recovery not expected', 'Expected later'];
    if (rate != null) {
      f.append(
        el(
          'p',
          '',
          (rate * 100).toFixed(1) +
            '% recovered in the ' +
            fiscal(r.year) +
            ' report.',
        ),
      );
      const bar = el('div', 'money');
      bar.setAttribute('aria-hidden', 'true');
      amounts.forEach((amount, i) => {
        const s = el('i');
        s.style.width = (amount * 100) / r.total + '%';
        s.title = labels[i] + ' · ' + cash(amount);
        bar.append(s);
      });
      f.append(bar);
    } else
      f.append(
        el(
          'p',
          'note',
          'The report does not allocate the full loss or gives no positive total. No percentage is calculated.',
        ),
      );
    amounts.forEach((amount, i) => {
      const line = el('div', 'legend');
      line.append(
        el('i', 'swatch ' + 'abc'[i]),
        el('span', '', labels[i]),
        el(
          'b',
          '',
          i > 0 && /cases before the courts/i.test(r.incident) && amount === 0
            ? 'Unavailable'
            : cash(amount),
        ),
      );
      f.append(line);
    });
    const { group, warning } = series(rows, r);
    h.replaceChildren(
      el(
        'h3',
        '',
        warning
          ? 'One row only'
          : group.length === 1
            ? 'One published entry'
            : 'Recovery history',
      ),
    );
    if (warning) h.append(el('p', '', warning));
    else if (group.length === 1)
      h.append(
        el(
          'p',
          'note',
          'No other report shares this ID in the release. Later recoveries may still occur.',
        ),
      );
    else {
      h.append(
        el(
          'p',
          'note',
          'Select a fiscal year to see its figures. Bars compare recovered dollars to the largest recovery shown.',
        ),
      );
      const max = Math.max(1, ...group.map((item) => item.got));
      for (const item of group) {
        const b = action(
          fiscal(item.year),
          () => {
            open(item);
            $('history')
              .querySelector('[aria-pressed=true]')
              .focus({ preventScroll: true });
          },
          'snap',
        );
        b.setAttribute('aria-pressed', r === item);
        const bar = el('span'),
          fill = el('i');
        fill.style.width = ((item.got || 0) * 100) / max + '%';
        bar.append(fill);
        b.append(bar, el('b', '', cash(item.got)));
        h.append(b);
      }
      const last = group.at(-1),
        prev = group.at(-2);
      if (last.got != null && prev.got != null)
        h.append(
          el(
            'p',
            'note',
            'Change in reported recovery from ' +
              fiscal(prev.year) +
              ' to ' +
              fiscal(last.year) +
              ' · ' +
              cash(last.got - prev.got),
          ),
        );
    }
    m.replaceChildren(
      el('p', '', r.type),
      el('p', '', r.incident),
      el(
        'p',
        '',
        'CSV row ' +
          count(r.line) +
          ' including header · ' +
          r.id +
          ' · ' +
          fiscal(r.year),
      ),
      link(data.source, 'Download Public Accounts CSV'),
    );
  }
  function filter() {
    filtered = matches(rows, {
      q: $('find').value,
      kind: $('kind').value,
      year: $('year').value,
      type: $('type').value,
    });
    page = 0;
    $('paper').hidden = !filtered.length;
    if (filtered.length) open(filtered[0]);
    else {
      current = null;
      list();
      $('list').append(
        el('p', 'note', 'No rows match. Try one word or reset the filters.'),
      );
      history.replaceState(null, '', location.pathname);
    }
  }
  for (const id of fields)
    $(id).addEventListener(id === 'find' ? 'input' : 'change', filter);
  function preset(id, scroll) {
    reset();
    $('paper').hidden = false;
    const r = rows.find((r) => r.id === id) || rows[0];
    $('find').value = r.id;
    filtered = rows.filter((x) => x.id === r.id);
    open(r, scroll);
  }
  for (const [label, id] of presets) {
    if (!rows.some((r) => r.id === id)) continue;
    const b = action(label, () => preset(id, true));
    b.dataset.id = id;
    $('cases').append(b);
  }
  $('find').addEventListener('focus', () => {
    if (rows.some((r) => r.id === $('find').value)) $('find').select();
  });
  document.querySelector('.return').onclick = (e) => {
    e.preventDefault();
    $('index').scrollIntoView();
    $('find').focus({ preventScroll: true });
  };
  $('reset').onclick = () => {
    reset();
    filter();
  };
  for (const [key, delta] of [
    ['prev', -1],
    ['next', 1],
  ])
    $(key).onclick = () => open(filtered[(page + delta) * perPage]);
  share($('share'));
  function selected() {
    const p = params();
    return rows.find((x) => x.id === p.get('id') && x.line === +p.get('line'));
  }
  const r = selected();
  preset(r?.id || presets[0][1], false);
  if (r) open(r);
  return (address) => {
    const target = address && selected();
    if (target && target !== current) {
      preset(target.id, false);
      open(target);
      return;
    }
    if (current) route({ id: current.id, line: current.line });
    else route({ tab: 'losses' });
  };
}
