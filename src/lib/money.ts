export function centsToDollars(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function formatMoney(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  return `${sign}$${centsToDollars(Math.abs(cents))}`;
}

export function dollarsToCents(dollars: number): number {
  return Math.round(dollars * 100);
}
