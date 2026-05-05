import { afterEach, describe, expect, it } from "vitest";
import {
  completeLevel1,
  loadProgress,
  resetProgressForTests,
  saveProgress,
} from "./levelProgress";

describe("levelProgress", () => {
  afterEach(() => {
    resetProgressForTests();
  });

  it("starts with level 2 locked", () => {
    expect(loadProgress().level2Unlocked).toBe(false);
  });

  it("unlocks level 2 after completing level 1", () => {
    const next = completeLevel1();
    expect(next.level2Unlocked).toBe(true);
    expect(loadProgress().level2Unlocked).toBe(true);
  });

  it("persists across save and load", () => {
    saveProgress({ level2Unlocked: true });
    expect(loadProgress().level2Unlocked).toBe(true);
  });
});
