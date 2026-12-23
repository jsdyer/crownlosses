export const fiscal = (y) => y + '–' + String(y + 1).slice(-2);
export function unpack({ rows, labels }) {
  return rows
    .map(
      ([id, year, prior, t, u, d, n, cases, total, got, lost, due, line]) => {
        const [type, incident, agency, name] = [t, u, d, n].map(
          (code, i) => labels[i][code],
        );
        return {
          id,
          year,
          prior,
          type,
          incident,
          agency,
          name: name || incident || type,
          cases,
          total,
          got,
          lost,
          due,
          line,
          category: /property/i.test(type)
            ? 'property'
            : /revenues/i.test(type)
              ? 'revenue'
              : 'money',
          key: [id, agency, name, incident]
            .join(' ')
            .toLowerCase()
            .replace(
              'royal canadian mounted police',
              'rcmp royal canadian mounted police',
            ),
        };
      },
    )
    .sort((a, b) => b.year - a.year || b.total - a.total || a.line - b.line);
}
export function series(rows, record) {
  const group = rows.filter((r) => r.id === record.id).reverse(),
    original = group.filter((r) => !r.prior);
  if (!original.length)
    return {
      warning:
        'The original predates this file or is missing. This update stands alone.',
    };
  if (
    original.length !== 1 ||
    new Set(group.map((r) => r.year)).size !== group.length ||
    group.some((r) => r.prior && r.prior !== original[0].year)
  )
    return {
      warning:
        'This ID has overlapping reports. We show this row on its own to avoid joining unrelated losses.',
    };
  return { group };
}
export function fraction(r) {
  return r.total > 0 &&
    [r.got, r.lost, r.due].every((x) => x != null && x >= 0) &&
    r.got + r.lost + r.due === r.total
    ? r.got / r.total
    : null;
}
export function matches(rows, { q, year, kind, type }) {
  const terms = q.toLowerCase().trim().split(/\s+/);
  return rows.filter(
    (r) =>
      (!year || r.year === +year) &&
      (!kind || kind === (r.prior ? 'update' : 'new')) &&
      (!type || type === r.category) &&
      terms.every((t) => r.key.includes(t)),
  );
}
