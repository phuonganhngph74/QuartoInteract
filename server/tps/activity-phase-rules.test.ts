import { describe, expect, it } from "vitest";

import {
  isPeerVisibilityAllowedInPhase,
  isSharePinningAllowedInPhase,
  isStudentSubmissionAllowedInPhase,
} from "./activity-phase-rules.js";

describe("activity phase rules", () => {
  it("allows student submissions only in THINK and PAIR", () => {
    expect(isStudentSubmissionAllowedInPhase("quiz", "THINK")).toBe(true);
    expect(isStudentSubmissionAllowedInPhase("quiz", "PAIR")).toBe(true);
    expect(isStudentSubmissionAllowedInPhase("quiz", "SHARE")).toBe(false);
    expect(isStudentSubmissionAllowedInPhase("quiz", "DONE")).toBe(false);
    expect(isStudentSubmissionAllowedInPhase("quiz", "INACTIVE")).toBe(false);

    expect(isStudentSubmissionAllowedInPhase("code", "THINK")).toBe(true);
    expect(isStudentSubmissionAllowedInPhase("code", "PAIR")).toBe(true);
    expect(isStudentSubmissionAllowedInPhase("code", "SHARE")).toBe(false);
  });

  it("allows peer visibility only for code activities in PAIR", () => {
    expect(isPeerVisibilityAllowedInPhase("code", "PAIR")).toBe(true);
    expect(isPeerVisibilityAllowedInPhase("code", "THINK")).toBe(false);
    expect(isPeerVisibilityAllowedInPhase("code", "SHARE")).toBe(false);
    expect(isPeerVisibilityAllowedInPhase("quiz", "PAIR")).toBe(false);
  });

  it("allows share pinning only for code activities in SHARE", () => {
    expect(isSharePinningAllowedInPhase("code", "SHARE")).toBe(true);
    expect(isSharePinningAllowedInPhase("code", "PAIR")).toBe(false);
    expect(isSharePinningAllowedInPhase("code", "DONE")).toBe(false);
    expect(isSharePinningAllowedInPhase("quiz", "SHARE")).toBe(false);
  });
});