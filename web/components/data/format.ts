// The one place numbers become text. Every figure the data patterns show passes through here (en-US, fixed digits).
const nf = (min: number, max = min) => new Intl.NumberFormat("en-US", { minimumFractionDigits: min, maximumFractionDigits: max });
const INT = nf(0);
const RATIO = nf(2);
const PROB = nf(3);
const RATE = nf(1);
const SPREAD = nf(0, 2);
const MILES = nf(0, 3);

export const fmt = {
  int: (v: number) => INT.format(v),
  miles: (v: number) => MILES.format(v), // millions of rider-only miles, as the snapshot gives them
  ratio: (v: number) => RATIO.format(v),
  prob: (v: number) => PROB.format(v),
  rate: (v: number) => RATE.format(v),
  spread: (v: number) => SPREAD.format(v),
  interval: ([lo, hi]: readonly number[]) => `${RATIO.format(lo)} to ${RATIO.format(hi)}`,
};
