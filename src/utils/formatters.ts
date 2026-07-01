export function formatCurrency(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatMonthYear(dateString: string): string {
  try {
    const d = new Date(dateString);
    return d.toLocaleString('default', { month: 'long', year: 'numeric' });
  } catch {
    return dateString;
  }
}
