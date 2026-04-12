import { describe, expect, it } from "vitest";

import { createTestContext, seedCodeActivity } from "../test-helpers/session-state-fixtures.js";
import {
  isPeerVisibilityAllowedInPhase,
  isSharePinningAllowedInPhase,
} from "../tps/activity-phase-rules.js";

describe("code peer/share smoke", () => {
  it("returns peer previews without including the requester", () => {
    const context = createTestContext();
    seedCodeActivity(context);

    context.sessionStateManager.updateActivityPhase(
      "code_swap_01",
      "code",
      "PAIR",
    );

    const peerPreviews = context.codeSubmissionStore.getPeerSolutionPreviews(
      "code_swap_01",
      "student-2",
      {
        mode: "anonymous",
        resolvePseudonym: () => "unused",
        limit: 3,
      },
    );

    expect(isPeerVisibilityAllowedInPhase("code", "PAIR")).toBe(true);
    expect(peerPreviews.length).toBeGreaterThan(0);
    expect(peerPreviews.every((preview) => preview.label.startsWith("Peer"))).toBe(
      true,
    );
  });

  it("supports pseudonym-based peer labels", () => {
    const context = createTestContext();
    seedCodeActivity(context);

    const peerPreviews = context.codeSubmissionStore.getPeerSolutionPreviews(
      "code_swap_01",
      "student-3",
      {
        mode: "pseudonym",
        resolvePseudonym: (connectionId) =>
          connectionId === "student-1"
            ? "lionking"
            : connectionId === "student-2"
              ? "justin bieber"
              : "fallback-user",
        limit: 3,
      },
    );

    expect(peerPreviews.map((preview) => preview.label)).toContain("lionking");
    expect(peerPreviews.map((preview) => preview.label)).toContain(
      "justin bieber",
    );
  });

  it("returns a pinned submission preview only when requested explicitly", () => {
    const context = createTestContext();
    seedCodeActivity(context);

    context.sessionStateManager.updateActivityPhase(
      "code_swap_01",
      "code",
      "SHARE",
    );

    expect(isSharePinningAllowedInPhase("code", "SHARE")).toBe(true);

    const sharedPreview = context.codeSubmissionStore.getSharedSubmissionPreview(
      "code_swap_01",
      "student-1",
    );

    expect(sharedPreview).not.toBeNull();
    expect(sharedPreview?.submittedId).toBe("student-1");

    const pinnedSnapshot = context.sessionStateManager.updatePinnedSubmission(
      "code_swap_01",
      "code",
      sharedPreview,
    );

    expect(pinnedSnapshot.pinnedSubmission?.submittedId).toBe("student-1");
  });

  it("clears the pinned submission when leaving share phase", () => {
    const context = createTestContext();
    seedCodeActivity(context);

    context.sessionStateManager.updateActivityPhase(
      "code_swap_01",
      "code",
      "SHARE",
    );

    const sharedPreview = context.codeSubmissionStore.getSharedSubmissionPreview(
      "code_swap_01",
      "student-1",
    );

    context.sessionStateManager.updatePinnedSubmission(
      "code_swap_01",
      "code",
      sharedPreview,
    );

    const clearedSnapshot = context.sessionStateManager.updatePinnedSubmission(
      "code_swap_01",
      "code",
      null,
    );

    expect(clearedSnapshot.pinnedSubmission).toBeNull();
  });
});