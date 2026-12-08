/** Parse YYYY-MM-DD as local calendar date (avoids UTC midnight shift). */
export function dateFromISO(iso: string): Date {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) throw new Error(`Fecha ISO inválida: ${iso}`);
  const [, y, mo, d] = m;
  return new Date(parseInt(y, 10), parseInt(mo, 10) - 1, parseInt(d, 10), 12, 0, 0);
}