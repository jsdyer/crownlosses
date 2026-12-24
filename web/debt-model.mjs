export const kinds = {
  A: ['Write-offs', 'The government removes a bad debt or worthless asset from its accounts.'],
  B: ['Forgiveness', 'The government pardons a debt or obligation.'],
  C: ['Remissions', 'The government reduces a debt or obligation.'],
  D: ['Waivers', 'The government gives up a right or claim.'],
};
export function rankDebts(rows, year, unit) {
  return Object.keys(kinds).map(code => {
    const records = rows.filter(r => r[0] === year && r[1] === code);
    const total = record => record[6+unit] + record[8+unit] + record[10+unit];
    records.sort((a,b) => total(b) - total(a));
    return {code, records, value:records.reduce((s,r) => s+total(r),0)};
  }).sort((a,b) => b.value-a.value);
}
