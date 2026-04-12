import { describe, expect, it } from "vitest";

import {
  createTestContext,
  seedCodeActivity,
  seedPollActivity,
  seedQuizActivity,
} from "../test-helpers/session-state-fixtures.js";

describe("reconnect sync smoke", () => {
  it("captures enough state in the session snapshot to reconstruct the classroom state", () => {
    const context = createTestContext();

    seedQuizActivity(context);
    seedPollActivity(context);
    seedCodeActivity(context);

    context.sessionStateManager.updateActivityPhase(
      "quiz_scope_01",
      "quiz",
      "THINK",
    );
    context.sessionStateManager.updateActivityRevealState(
      "quiz_scope_01",
      "quiz",
      true,
    );

    context.sessionStateManager.updateActivityPhase(
      "poll_confidence_01",
      "poll",
      "PAIR",
    );

    context.sessionStateManager.updateActivityPhase(
      "code_swap_01",
      "code",
      "SHARE",
    );
    context.sessionStateManager.updateActivityTimer(
      "code_swap_01",
      "code",
      "start",
      120000,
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

    const snapshot = context.sessionStateManager.createSessionStateSnapshot();

    const quizState = snapshot.activities.find(
      (activity) => activity.activityId === "quiz_scope_01",
    );
    const pollState = snapshot.activities.find(
      (activity) => activity.activityId === "poll_confidence_01",
    );
    const codeState = snapshot.activities.find(
      (activity) => activity.activityId === "code_swap_01",
    );

    expect(quizState?.phase).toBe("THINK");
    expect(quizState?.revealState.revealed).toBe(true);

    expect(pollState?.phase).toBe("PAIR");

    expect(codeState?.phase).toBe("SHARE");
    expect(codeState?.timer.running).toBe(true);
    expect(codeState?.pinnedSubmission?.submittedId).toBe("student-1");

    expect(snapshot.quizActivities).toHaveLength(1);
    expect(snapshot.pollActivities).toHaveLength(1);
    expect(snapshot.codeActivities).toHaveLength(1);
  });

  it("normalizes stale state before exposing it to reconnecting clients", () => {
    const context = createTestContext();

    seedQuizActivity(context);
    seedCodeActivity(context);

    context.sessionStateManager.updateActivityRevealState(
      "quiz_scope_01",
      "quiz",
      true,
    );
    context.sessionStateManager.updateActivityPhase(
      "quiz_scope_01",
      "quiz",
      "THINK",
    );

    context.sessionStateManager.updateActivityPhase(
      "code_swap_01",
      "code",
      "SHARE",
    );
    context.sessionStateManager.updateActivityTimer(
      "code_swap_01",
      "code",
      "start",
      1000,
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

    context.sessionStateManager.updateActivityPhase(
      "code_swap_01",
      "code",
      "DONE",
    );

    const snapshot = context.sessionStateManager.createSessionStateSnapshot();

    const quizState = snapshot.activities.find(
      (activity) => activity.activityId === "quiz_scope_01",
    );
    const codeState = snapshot.activities.find(
      (activity) => activity.activityId === "code_swap_01",
    );

    expect(quizState?.phase).toBe("THINK");
    expect(quizState?.revealState.revealed).toBe(false);

    expect(codeState?.phase).toBe("DONE");
    expect(codeState?.timer.running).toBe(false);
    expect(codeState?.timer.durationMs).toBeNull();
    expect(codeState?.pinnedSubmission).toBeNull();
  });
});