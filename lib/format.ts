const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function formatMonthDate(dateStr: string): string {
  if (!dateStr) return "";
  const match = dateStr.match(/^(\d{4})-(\d{2})$/);
  if (!match) return dateStr;
  const month = parseInt(match[2], 10);
  return `${MONTH_NAMES[month - 1]} ${match[1]}`;
}

export function formatDateRange(
  startDate: string,
  endDate: string | undefined,
  current: boolean,
): string {
  const start = formatMonthDate(startDate);
  if (current) return `${start} — Present`;
  const end = formatMonthDate(endDate ?? "");
  return end ? `${start} — ${end}` : start;
}
