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
});
