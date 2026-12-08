/** Período zafra cañera argentina: mayo Y hasta abril Y+1 → "Y/(Y+1)" */
export function getPeriodoZafraActual(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const startYear = month >= 5 ? year : year - 1;
  const endShort = ((startYear + 1) % 100).toString().padStart(2, '0');
  return `${startYear}/${endShort}`;
}

/** @deprecated Usar getPeriodoZafraActual */
export const getCampañaActual = getPeriodoZafraActual;