import { describe, expect, it } from "vitest";

import { CodeSubmissionStore } from "../../code-editor/code-submission-store.js";
import { PollStore } from "../../poll/poll-store.js";
import { QuizStore } from "../../quiz/quiz-store.js";
import { ActivityRegistry } from "../activity-registry.js";
import { SessionStateManager } from "../session-state-manager.js";

describe("SessionStateManager", () => {
  it("creates a session snapshot with activities and quiz aggregates", () => {
    const codeSubmissionStore = new CodeSubmissionStore();
    const pollStore = new PollStore();
    const quizStore = new QuizStore();
    const activityRegistry = new ActivityRegistry();
    const sessionStateManager = new SessionStateManager(
      activityRegistry,
      quizStore,
      pollStore,
      codeSubmissionStore,
    );

    sessionStateManager.ensureActivityRegistered("quiz_scope_01", "quiz");
    quizStore.submitAnswer("quiz_scope_01", "student-1", "A");

    const sessionSnapshot = sessionStateManager.createSessionStateSnapshot();

    expect(sessionSnapshot.activities).toHaveLength(1);
    expect(sessionSnapshot.activities[0]?.activityId).toBe("quiz_scope_01");

    expect(sessionSnapshot.quizActivities).toHaveLength(1);
    expect(sessionSnapshot.quizActivities[0]?.activityId).toBe("quiz_scope_01");
    expect(sessionSnapshot.quizActivities[0]?.distribution).toEqual({
      A: 1,
    });
    expect(sessionSnapshot.pollActivities).toEqual([]);
    expect(sessionSnapshot.codeActivities).toEqual([]);
  });

  it("updates the reveal state through the session state manager", () => {
    const codeSubmissionStore = new CodeSubmissionStore();
    const pollStore = new PollStore();
    const quizStore = new QuizStore();
    const activityRegistry = new ActivityRegistry();
    const sessionStateManager = new SessionStateManager(
      activityRegistry,
      quizStore,
      pollStore,
      codeSubmissionStore,
    );

    sessionStateManager.ensureActivityRegistered("quiz_scope_01", "quiz");

    const updatedActivitySnapshot =
      sessionStateManager.updateActivityRevealState(
        "quiz_scope_01",
        "quiz",
        true,
      );

    expect(updatedActivitySnapshot.revealState.revealed).toBe(true);
    expect(updatedActivitySnapshot.revealState.updatedAt).not.toBeNull();
  });
});
