import { describe, expect, it } from "vitest";

import { CodeSubmissionStore } from "./code-submission-store.js";

describe("CodeSubmissionStore", () => {
  it("stores submissions and returns teacher summaries with correctness metadata", () => {
    const submissionStore = new CodeSubmissionStore();

    submissionStore.storeSubmission(
      "code_swap_01",
      "student-1",
      "public class Solution { }",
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

    submissionStore.storeSubmission(
      "code_swap_01",
      "student-2",
      "public class Solution { static int x = 1; }",
      {
        activityId: "code_swap_01",
        compiled: false,
        compilationError: "syntax error",
        tests: [],
        receivedAt: Date.now(),
      },
    );

    const summary = submissionStore.getSubmissionSummary("code_swap_01");

    expect(summary.activityId).toBe("code_swap_01");
    expect(summary.totalSubmissions).toBe(2);
    expect(summary.latestSubmissions).toHaveLength(2);
    expect(
      summary.latestSubmissions.some((submission) => submission.passed),
    ).toBe(true);
    expect(
      summary.latestSubmissions.some((submission) => !submission.compiled),
    ).toBe(true);
  });

  it("returns anonymous peer labels when anonymous mode is active", () => {
    const submissionStore = new CodeSubmissionStore();

    submissionStore.storeSubmission(
      "code_swap_01",
      "student-1",
      "public class Solution { static int a = 1; }",
      null,
    );
    submissionStore.storeSubmission(
      "code_swap_01",
      "student-2",
      "public class Solution { static int b = 2; }",
      null,
    );
    submissionStore.storeSubmission(
      "code_swap_01",
      "student-3",
      "public class Solution { static int c = 3; }",
      null,
    );

    const peerSolutions = submissionStore.getPeerSolutionPreviews(
      "code_swap_01",
      "student-2",
      {
        mode: "anonymous",
        resolvePseudonym: () => "should-not-be-used",
        limit: 3,
      },
    );

    expect(peerSolutions.length).toBe(2);
    expect(peerSolutions[0]?.label).toBe("Peer 1");
    expect(peerSolutions[1]?.label).toBe("Peer 2");
  });

  it("returns pseudonym labels when pseudonym mode is active", () => {
    const submissionStore = new CodeSubmissionStore();

    submissionStore.storeSubmission(
      "code_swap_01",
      "student-1",
      "public class Solution { static int a = 1; }",
      null,
    );
    submissionStore.storeSubmission(
      "code_swap_01",
      "student-2",
      "public class Solution { static int b = 2; }",
      null,
    );

    const peerSolutions = submissionStore.getPeerSolutionPreviews(
      "code_swap_01",
      "student-2",
      {
        mode: "pseudonym",
        resolvePseudonym: (connectionId) =>
          connectionId === "student-1" ? "lionking" : "fallback-name",
        limit: 3,
      },
    );

    expect(peerSolutions.length).toBe(1);
    expect(peerSolutions[0]?.label).toBe("lionking");
  });

  it("returns a shared submission preview for a specific submitter", () => {
    const submissionStore = new CodeSubmissionStore();

    submissionStore.storeSubmission(
      "code_swap_01",
      "student-42",
      `public class Solution {
  public static int[] swap(int a, int b) {
    return new int[] { b, a };
  }
}`,
      null,
    );

    const sharedPreview = submissionStore.getSharedSubmissionPreview(
      "code_swap_01",
      "student-42",
    );

    expect(sharedPreview).not.toBeNull();
    expect(sharedPreview?.submittedId).toBe("student-42");
    expect(sharedPreview?.codePreview).toContain("swap");
  });

  it("returns null when the requested shared submission does not exist", () => {
    const submissionStore = new CodeSubmissionStore();

    const sharedPreview = submissionStore.getSharedSubmissionPreview(
      "code_swap_01",
      "missing-student",
    );

    expect(sharedPreview).toBeNull();
  });

  it("prefers non-passing peers for a student who passes all tests", () => {
    const submissionStore = new CodeSubmissionStore();

    storeSubmissionWithOutcome(submissionStore, "student-pass", "pass_all");
    storeSubmissionWithOutcome(submissionStore, "student-partial", "partial_fail");
    storeSubmissionWithOutcome(submissionStore, "student-hard", "hard_fail");

    const peerSolutions = submissionStore.getPeerSolutionPreviews(
      "code_swap_01",
      "student-pass",
      {
        mode: "pseudonym",
        resolvePseudonym: (connectionId) => connectionId,
        limit: 2,
      },
    );

    expect(peerSolutions.map((preview) => preview.label)).toEqual([
      "student-partial",
      "student-hard",
    ]);
  });

  it("prefers a passing peer for a hard-failing student", () => {
    const submissionStore = new CodeSubmissionStore();

    storeSubmissionWithOutcome(submissionStore, "student-pass", "pass_all");
    storeSubmissionWithOutcome(submissionStore, "student-partial", "partial_fail");
    storeSubmissionWithOutcome(submissionStore, "student-hard", "hard_fail");

    const peerSolutions = submissionStore.getPeerSolutionPreviews(
      "code_swap_01",
      "student-hard",
      {
        mode: "pseudonym",
        resolvePseudonym: (connectionId) => connectionId,
        limit: 2,
      },
    );

    expect(peerSolutions.map((preview) => preview.label)).toEqual([
      "student-pass",
      "student-partial",
    ]);
  });

  it("falls back to partial-fail peers before hard-fail peers when nobody passes", () => {
    const submissionStore = new CodeSubmissionStore();

    storeSubmissionWithOutcome(submissionStore, "student-partial-a", "partial_fail");
    storeSubmissionWithOutcome(submissionStore, "student-partial-b", "partial_fail");
    storeSubmissionWithOutcome(submissionStore, "student-hard", "hard_fail");

    const peerSolutions = submissionStore.getPeerSolutionPreviews(
      "code_swap_01",
      "student-hard",
      {
        mode: "pseudonym",
        resolvePseudonym: (connectionId) => connectionId,
        limit: 2,
      },
    );

    expect(peerSolutions).toHaveLength(2);
    expect(peerSolutions.every((preview) => preview.label.startsWith("student-partial"))).toBe(
      true,
    );
  });

  it("falls back to hard-fail peers before other partial peers for a partial solution when nobody passes", () => {
    const submissionStore = new CodeSubmissionStore();

    storeSubmissionWithOutcome(submissionStore, "student-partial-a", "partial_fail");
    storeSubmissionWithOutcome(submissionStore, "student-partial-b", "partial_fail");
    storeSubmissionWithOutcome(submissionStore, "student-hard", "hard_fail");

    const peerSolutions = submissionStore.getPeerSolutionPreviews(
      "code_swap_01",
      "student-partial-a",
      {
        mode: "pseudonym",
        resolvePseudonym: (connectionId) => connectionId,
        limit: 2,
      },
    );

    expect(peerSolutions.map((preview) => preview.label)).toEqual([
      "student-hard",
      "student-partial-b",
    ]);
  });

  it("creates stable one-to-one pairings that are reciprocal when the class size is even", () => {
    const submissionStore = new CodeSubmissionStore();

    storeSubmissionWithOutcome(submissionStore, "student-pass-a", "pass_all");
    storeSubmissionWithOutcome(submissionStore, "student-pass-b", "pass_all");
    storeSubmissionWithOutcome(
      submissionStore,
      "student-partial-a",
      "partial_fail",
    );
    storeSubmissionWithOutcome(submissionStore, "student-hard-a", "hard_fail");

    const passPeerLabels = submissionStore
      .getPeerSolutionPreviews("code_swap_01", "student-pass-a", {
        mode: "pseudonym",
        resolvePseudonym: (connectionId) => connectionId,
        limit: 3,
      })
      .map((preview) => preview.label);
    const partialPeerLabels = submissionStore
      .getPeerSolutionPreviews("code_swap_01", "student-partial-a", {
        mode: "pseudonym",
        resolvePseudonym: (connectionId) => connectionId,
        limit: 3,
      })
      .map((preview) => preview.label);

    expect(passPeerLabels).toEqual(["student-partial-a"]);
    expect(partialPeerLabels).toEqual(["student-pass-a"]);
  });

  it("creates a single trio when the class size is odd so nobody is left without peers", () => {
    const submissionStore = new CodeSubmissionStore();

    storeSubmissionWithOutcome(submissionStore, "student-pass-a", "pass_all");
    storeSubmissionWithOutcome(submissionStore, "student-pass-b", "pass_all");
    storeSubmissionWithOutcome(
      submissionStore,
      "student-partial-a",
      "partial_fail",
    );
    storeSubmissionWithOutcome(submissionStore, "student-hard-a", "hard_fail");
    storeSubmissionWithOutcome(submissionStore, "student-hard-b", "hard_fail");

    const hardPeerLabels = submissionStore
      .getPeerSolutionPreviews("code_swap_01", "student-hard-b", {
        mode: "pseudonym",
        resolvePseudonym: (connectionId) => connectionId,
        limit: 3,
      })
      .map((preview) => preview.label);
    const partialPeerLabels = submissionStore
      .getPeerSolutionPreviews("code_swap_01", "student-partial-a", {
        mode: "pseudonym",
        resolvePseudonym: (connectionId) => connectionId,
        limit: 3,
      })
      .map((preview) => preview.label);

    expect(hardPeerLabels).toEqual(["student-pass-a", "student-partial-a"]);
    expect(partialPeerLabels).toContain("student-pass-a");
    expect(partialPeerLabels).toContain("student-hard-b");
  });
});

function storeSubmissionWithOutcome(
  submissionStore: CodeSubmissionStore,
  connectionId: string,
  outcome: "pass_all" | "partial_fail" | "hard_fail",
): void {
  const receivedAt = Date.now();

  submissionStore.storeSubmission(
    "code_swap_01",
    connectionId,
    `public class Solution { static String id = "${connectionId}"; }`,
    buildResultForOutcome("code_swap_01", outcome, receivedAt),
  );
}

function buildResultForOutcome(
  activityId: string,
  outcome: "pass_all" | "partial_fail" | "hard_fail",
  receivedAt: number,
) {
  if (outcome === "pass_all") {
    return {
      activityId,
      compiled: true,
      tests: [
        {
          name: "test-1",
          passed: true,
          expected: "1",
          actual: "1",
        },
      ],
      receivedAt,
    };
  }

  if (outcome === "partial_fail") {
    return {
      activityId,
      compiled: true,
      tests: [
        {
          name: "test-1",
          passed: true,
          expected: "1",
          actual: "1",
        },
        {
          name: "test-2",
          passed: false,
          expected: "2",
          actual: "0",
        },
      ],
      receivedAt,
    };
  }

  return {
    activityId,
    compiled: false,
    compilationError: "missing semicolon",
    tests: [],
    receivedAt,
  };
}
