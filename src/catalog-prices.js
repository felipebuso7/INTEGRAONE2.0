export function parseCatalogPrice(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const raw = String(value).trim();
  if (typeof value === 'number' && !/^\d+(?:\.\d{1,2})?$/.test(raw)) return null;
  const brazilian = raw.replace(/^R\$\s*/, '');
  if (!brazilian) return null;
  let decimal;
  if (raw.startsWith('R$') || brazilian.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(brazilian)) {
    if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(brazilian)) return null;
    decimal = brazilian.replace(/\./g, '').replace(',', '.');
  } else {
    if (!/^\d+(?:\.\d{1,2})?$/.test(brazilian)) return null;
    decimal = brazilian;
  }
  const [integer, cents = ''] = decimal.split('.');
  const units = integer.replace(/^0+(?=\d)/, '');
  return units.length <= 12 ? `${units}.${cents.padEnd(2, '0')}` : null;
}
