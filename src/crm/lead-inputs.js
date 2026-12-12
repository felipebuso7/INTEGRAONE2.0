const BRAZIL_PHONE_LENGTHS = new Set([10, 11]);

export function digitsOnly(value) {
  return String(value ?? '').replace(/\D/g, '');
}

export function normalizeBrazilPhone(value) {
  const digits = digitsOnly(value);
  return digits ? digits : null;
}

export function formatBrazilPhone(value) {
  const digits = digitsOnly(value).slice(0, 11);
  if (digits.length > 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  if (digits.length > 6) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  if (digits.length > 2) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return digits;
}

export function validateBrazilPhone(value) {
  const raw = String(value ?? '').trim();
  const digits = digitsOnly(value);
  if (!raw) return null;
  if (!digits) return 'Informe apenas números no telefone.';
  return BRAZIL_PHONE_LENGTHS.has(digits.length) ? null : 'Informe um telefone com DDD e 8 ou 9 dígitos.';
}

export function parseBrazilCurrency(value) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) / 100 : null;
  const raw = String(value).trim().replace(/R\$\s*/gi, '').replace(/\s/g, '');
  if (!raw || !/^[0-9.,]+$/.test(raw)) return null;
  const normalized = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw;
  const number = Number(normalized);
  return Number.isFinite(number) && number >= 0 ? Math.round(number * 100) / 100 : null;
}

export function formatBrazilCurrency(value) {
  const parsed = parseBrazilCurrency(value);
  return parsed === null ? '' : parsed.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/\u00a0/g, ' ');
}
