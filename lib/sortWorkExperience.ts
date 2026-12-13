/** Current roles first, then earlier start dates; blank dates sort last. */
export function sortWorkExperienceByCurrentThenStartDate<
  T extends { startDate?: string | null; current?: boolean },
>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => {
    if (Boolean(a.current) !== Boolean(b.current)) {
      return a.current ? -1 : 1;
    }

    const startA = a.startDate?.trim() ?? "";
    const startB = b.startDate?.trim() ?? "";
    if (!startA) return startB ? 1 : 0;
    if (!startB) return -1;
    return startA.localeCompare(startB);
  });
}
