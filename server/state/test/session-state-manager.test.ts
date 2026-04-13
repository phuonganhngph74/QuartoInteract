import { describe, expect, it } from "vitest";

import { CodeSubmissionStore } from "../../code-editor/code-submission-store.js";
import { PollStore } from "../../poll/poll-store.js";
import { QuizStore } from "../../quiz/quiz-store.js";
import { ActivityRegistry } from "../activity-registry.js";
import { SessionStateManager } from "../session-state-manager.js";

describe("SessionStateManager", () => {
  it("creates a session snapshot with activity state, quiz aggregates, poll aggregates, and code summaries", () => {
    const quizStore = new QuizStore();
    const pollStore = new PollStore();
    const codeSubmissionStore = new CodeSubmissionStore();
    const activityRegistry = new ActivityRegistry();

    const sessionStateManager = new SessionStateManager(
      activityRegistry,
      quizStore,
      pollStore,
      codeSubmissionStore,
    );

    sessionStateManager.ensureActivityRegistered("quiz_scope_01", "quiz");
    sessionStateManager.ensureActivityRegistered("poll_confidence_01", "poll");
    sessionStateManager.ensureActivityRegistered("code_swap_01", "code");

    quizStore.submitAnswer("quiz_scope_01", "student-1", "A");
    pollStore.submitAnswer("poll_confidence_01", "student-1", "B");
    codeSubmissionStore.storeSubmission(
      "code_swap_01",
      "student-1",
      "public class Solution { }",
      null,
    );

    const snapshot = sessionStateManager.createSessionStateSnapshot();

    expect(snapshot.activities).toHaveLength(3);
    expect(snapshot.quizActivities).toHaveLength(1);
    expect(snapshot.pollActivities).toHaveLength(1);
    expect(snapshot.codeActivities).toHaveLength(1);
  });

  it("updates phase, timer, reveal state, and pinned submission through the session manager", () => {
    const sessionStateManager = new SessionStateManager(
      new ActivityRegistry(),
      new QuizStore(),
      new PollStore(),
      new CodeSubmissionStore(),
    );

    sessionStateManager.ensureActivityRegistered("code_swap_01", "code");

    const phaseSnapshot = sessionStateManager.updateActivityPhase(
      "code_swap_01",
      "code",
      "SHARE",
    );
    expect(phaseSnapshot.phase).toBe("SHARE");

    const timerSnapshot = sessionStateManager.updateActivityTimer(
      "code_swap_01",
      "code",
      "start",
      60000,
    );
    expect(timerSnapshot.timer.running).toBe(true);

    const revealSnapshot = sessionStateManager.updateActivityRevealState(
      "code_swap_01",
      "code",
      true,
    );
    expect(revealSnapshot.revealState.revealed).toBe(true);

    const pinnedSnapshot = sessionStateManager.updatePinnedSubmission(
      "code_swap_01",
      "code",
      {
        submittedId: "student-9",
        submittedAt: 123,
        codePreview: "public class Solution {}",
      },
    );
    expect(pinnedSnapshot.pinnedSubmission?.submittedId).toBe("student-9");
  });

  it("resets a single activity and clears its aggregate state", () => {
    const quizStore = new QuizStore();
    const pollStore = new PollStore();
    const codeSubmissionStore = new CodeSubmissionStore();
    const activityRegistry = new ActivityRegistry();

    const sessionStateManager = new SessionStateManager(
      activityRegistry,
      quizStore,
      pollStore,
      codeSubmissionStore,
    );

    sessionStateManager.ensureActivityRegistered("code_swap_01", "code");
    sessionStateManager.updateActivityPhase("code_swap_01", "code", "SHARE");
    sessionStateManager.updateActivityTimer(
      "code_swap_01",
      "code",
      "start",
      60000,
    );
    sessionStateManager.updatePinnedSubmission("code_swap_01", "code", {
      submittedId: "student-1",
      submittedAt: 123,
      codePreview: "preview",
    });
    codeSubmissionStore.storeSubmission(
      "code_swap_01",
      "student-1",
      "public class Solution {}",
      null,
    );

    const resetSnapshot = sessionStateManager.resetActivity(
      "code_swap_01",
      "code",
    );
    const sessionSnapshot = sessionStateManager.createSessionStateSnapshot();

    expect(resetSnapshot.phase).toBe("INACTIVE");
    expect(resetSnapshot.timer.running).toBe(false);
    expect(resetSnapshot.timer.durationMs).toBeNull();
    expect(resetSnapshot.pinnedSubmission).toBeNull();
    expect(resetSnapshot.revealState.revealed).toBe(false);
    expect(sessionSnapshot.codeActivities).toHaveLength(0);
  });

  it("resets all registered activities and clears all aggregate stores", () => {
    const quizStore = new QuizStore();
    const pollStore = new PollStore();
    const codeSubmissionStore = new CodeSubmissionStore();
    const activityRegistry = new ActivityRegistry();

    const sessionStateManager = new SessionStateManager(
      activityRegistry,
      quizStore,
      pollStore,
      codeSubmissionStore,
    );

    sessionStateManager.ensureActivityRegistered("quiz_scope_01", "quiz");
    sessionStateManager.ensureActivityRegistered("poll_scope_01", "poll");
    sessionStateManager.ensureActivityRegistered("code_scope_01", "code");

    quizStore.submitAnswer("quiz_scope_01", "student-1", "A");
    pollStore.submitAnswer("poll_scope_01", "student-1", "B");
    codeSubmissionStore.storeSubmission(
      "code_scope_01",
      "student-1",
      "public class Solution {}",
      null,
    );
    sessionStateManager.updateActivityPhase("quiz_scope_01", "quiz", "THINK");
    sessionStateManager.updateActivityPhase("poll_scope_01", "poll", "PAIR");
    sessionStateManager.updateActivityPhase("code_scope_01", "code", "SHARE");

    const resetSnapshots = sessionStateManager.resetAllActivities();
    const sessionSnapshot = sessionStateManager.createSessionStateSnapshot();

    expect(resetSnapshots).toHaveLength(3);
    expect(
      resetSnapshots.every((activitySnapshot) => activitySnapshot.phase === "INACTIVE"),
    ).toBe(true);
    expect(sessionSnapshot.quizActivities).toHaveLength(0);
    expect(sessionSnapshot.pollActivities).toHaveLength(0);
    expect(sessionSnapshot.codeActivities).toHaveLength(0);
  });
});
