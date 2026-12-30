export const percentChange = (before: number, after: number) =>
  before ? Math.round(((after - before) / before) * 100) : 0

export const signed = (value: number) => (value > 0 ? `+${value}` : String(value))
