/** Center of each equalizer band, in Hz. The first and last also cover everything beyond them. */
export const EQ_FREQUENCIES = [60, 150, 400, 1000, 2400, 6000, 15000] as const;
export const EQ_LABELS = ['60', '150', '400', '1K', '2.4K', '6K', '15K'] as const;
export const EQ_MAX_DB = 12;
