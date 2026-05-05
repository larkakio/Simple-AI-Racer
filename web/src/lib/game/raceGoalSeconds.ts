/** Survive this many seconds to clear level 1 (override for QA). */
export function getLevel1GoalSeconds(): number {
  const raw = process.env.NEXT_PUBLIC_LEVEL1_GOAL_SECONDS;
  if (raw) {
    const n = Number.parseInt(raw, 10);
    if (Number.isFinite(n) && n > 0 && n <= 3600) return n;
  }
  return 45;
}
