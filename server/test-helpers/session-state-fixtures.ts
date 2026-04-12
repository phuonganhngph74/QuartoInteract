import { CodeSubmissionStore } from "../code-editor/code-submission-store.js";
import { PollStore } from "../poll/poll-store.js";
import { QuizStore } from "../quiz/quiz-store.js";
import { ActivityRegistry } from "../state/activity-registry.js";
import { SessionStateManager } from "../state/session-state-manager.js";

export interface TestContext {
  quizStore: QuizStore;
  pollStore: PollStore;
  codeSubmissionStore: CodeSubmissionStore;
  activityRegistry: ActivityRegistry;
  sessionStateManager: SessionStateManager;
}

export function createTestContext(): TestContext {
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

  return {
    quizStore,
    pollStore,
    codeSubmissionStore,
    activityRegistry,
    sessionStateManager,
  };
}

export function seedQuizActivity(context: TestContext): void {
  context.sessionStateManager.ensureActivityRegistered("quiz_scope_01", "quiz");
  context.quizStore.submitAnswer("quiz_scope_01", "student-1", "A");
  context.quizStore.submitAnswer("quiz_scope_01", "student-2", "B");
}

export function seedPollActivity(context: TestContext): void {
  context.sessionStateManager.ensureActivityRegistered(
    "poll_confidence_01",
    "poll",
  );
  context.pollStore.submitAnswer("poll_confidence_01", "student-1", "A");
  context.pollStore.submitAnswer("poll_confidence_01", "student-2", "C");
}

export function seedCodeActivity(context: TestContext): void {
  context.sessionStateManager.ensureActivityRegistered("code_swap_01", "code");

  context.codeSubmissionStore.storeSubmission(
    "code_swap_01",
    "student-1",
    `public class Solution {
  public static int[] swap(int a, int b) {
    return new int[] { b, a };
  }
}`,
    {
      activityId: "code_swap_01",
      compiled: true,
      tests: [
        {
          name: "basic-case",
          passed: true,
          expected: "[2, 1]",
          actual: "[2, 1]",
        },
      ],
      receivedAt: Date.now(),
    },
  );

  context.codeSubmissionStore.storeSubmission(
    "code_swap_01",
    "student-2",
    `public class Solution {
  public static int[] swap(int a, int b) {
    return new int[] { a, b };
  }
}`,
    {
      activityId: "code_swap_01",
      compiled: true,
      tests: [
        {
          name: "basic-case",
          passed: false,
          expected: "[2, 1]",
          actual: "[1, 2]",
        },
      ],
      receivedAt: Date.now(),
    },
  );

  context.codeSubmissionStore.storeSubmission(
    "code_swap_01",
    "student-3",
    `public class Solution {
  public static int[] swap(int a, int b) {
    return new int[] { b, a }
  }
}`,
    {
      activityId: "code_swap_01",
      compiled: false,
      compilationError: "missing semicolon",
      tests: [],
      receivedAt: Date.now(),
    },
  );
}