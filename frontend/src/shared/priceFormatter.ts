const numberFormatter = new Intl.NumberFormat('es-PE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const priceFormatter = {
  format: (monto: number) => `S/ ${numberFormatter.format(monto)}`,
};
