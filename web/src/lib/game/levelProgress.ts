const STORAGE_KEY = "simple-ai-racer-progress";

export type GameProgress = {
  level2Unlocked: boolean;
};

export function defaultProgress(): GameProgress {
  return { level2Unlocked: false };
}

export function loadProgress(): GameProgress {
  if (typeof window === "undefined") return defaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress();
    const parsed = JSON.parse(raw) as Partial<GameProgress>;
    return {
      level2Unlocked: Boolean(parsed.level2Unlocked),
    };
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(p: GameProgress): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
}

/** Call when the player clears survival level 1. */
export function completeLevel1(): GameProgress {
  const next: GameProgress = { level2Unlocked: true };
  saveProgress(next);
  return next;
}

/** Test helper — clears saved progress. */
export function resetProgressForTests(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
}
