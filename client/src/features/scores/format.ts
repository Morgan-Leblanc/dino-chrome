const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const numberFormat = new Intl.NumberFormat('fr-FR');

export const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : dateFormat.format(date);
};

export const formatNumber = (value: number) => numberFormat.format(value);

/** French ordinal: 1er, 2e, 42e. */
export const formatRank = (rank: number) => (rank === 1 ? '1er' : `${rank}e`);
