export function departments(report) {
  return [...new Set(report.data.map((r) => r[0]))].sort((a, b) =>
    a.localeCompare(b, 'en'),
  );
}
export function summarize(
  report,
  query = '',
  department = '',
  metric = 'rows',
) {
  const terms = query.toLowerCase().trim().split(/\s+/);
  const groups = new Map();
  let amount = 0,
    rows = 0;
  for (const [dept, name, n, dollars, lines] of report.data) {
    if (department && dept !== department) continue;
    if (!terms.every((t) => name.toLowerCase().includes(t))) continue;
    if (!groups.has(name))
      groups.set(name, { name, rows: 0, amount: 0, items: [] });
    const g = groups.get(name);
    g.rows += n;
    g.amount += dollars;
    g.items.push({ name: dept, rows: n, amount: dollars, lines });
    rows += n;
    amount += dollars;
  }
  const order = (a, b) =>
    b[metric] - a[metric] || a.name.localeCompare(b.name, 'en');
  const ranked = [...groups.values()].sort(order);
  for (const g of ranked) g.items.sort(order);
  return {
    ranked,
    rows,
    amount,
    scale: Math.max(1, ...ranked.map((r) => Math.abs(r[metric]))),
  };
}
export function rowRanges(lines) {
  const chunks = [];
  for (const i of lines) {
    const last = chunks.at(-1);
    if (last && i === last[1] + 1) last[1] = i;
    else chunks.push([i, i]);
  }
  return chunks.map(([a, b]) => (a === b ? a : a + '–' + b)).join(', ');
}
