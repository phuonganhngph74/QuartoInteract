import { describe, expect, it } from "vitest";

import {
  isPeerVisibilityAllowedInPhase,
  isSharePinningAllowedInPhase,
  isStudentSubmissionAllowedInPhase,
} from "./activity-phase-rules.js";
import { createTestContext } from "../test-helpers/session-state-fixtures.js";

describe("TPS flow smoke", () => {
  it("supports a typical code activity phase progression", () => {
    const context = createTestContext();

    context.sessionStateManager.ensureActivityRegistered("code_swap_01", "code");

    const thinkSnapshot = context.sessionStateManager.updateActivityPhase(
      "code_swap_01",
      "code",
      "THINK",
    );
    expect(thinkSnapshot.phase).toBe("THINK");
    expect(isStudentSubmissionAllowedInPhase("code", thinkSnapshot.phase)).toBe(
      true,
    );

    const pairSnapshot = context.sessionStateManager.updateActivityPhase(
      "code_swap_01",
      "code",
      "PAIR",
    );
    expect(pairSnapshot.phase).toBe("PAIR");
    expect(isPeerVisibilityAllowedInPhase("code", pairSnapshot.phase)).toBe(
      true,
    );

    const shareSnapshot = context.sessionStateManager.updateActivityPhase(
      "code_swap_01",
      "code",
      "SHARE",
    );
    expect(shareSnapshot.phase).toBe("SHARE");
    expect(isStudentSubmissionAllowedInPhase("code", shareSnapshot.phase)).toBe(
      false,
    );
    expect(isSharePinningAllowedInPhase("code", shareSnapshot.phase)).toBe(
      true,
    );

    const doneSnapshot = context.sessionStateManager.updateActivityPhase(
      "code_swap_01",
      "code",
      "DONE",
    );
    expect(doneSnapshot.phase).toBe("DONE");
    expect(isStudentSubmissionAllowedInPhase("code", doneSnapshot.phase)).toBe(
      false,
    );
  });

  it("applies the same submission rule shape to quiz and poll", () => {
    expect(isStudentSubmissionAllowedInPhase("quiz", "THINK")).toBe(true);
    expect(isStudentSubmissionAllowedInPhase("quiz", "PAIR")).toBe(true);
    expect(isStudentSubmissionAllowedInPhase("quiz", "SHARE")).toBe(false);

    expect(isStudentSubmissionAllowedInPhase("poll", "THINK")).toBe(true);
    expect(isStudentSubmissionAllowedInPhase("poll", "PAIR")).toBe(true);
    expect(isStudentSubmissionAllowedInPhase("poll", "DONE")).toBe(false);
  });
});