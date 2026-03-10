import { describe, expect, it } from "vitest";

import { CodeSubmissionStore } from "./code-submission-store.js";

describe("CodeSubmissionStore", () => {
  it("stores submissions and returns teacher summaries", () => {
    const submissionStore = new CodeSubmissionStore();

    submissionStore.storeSubmission(
      "code_swap_01",
      "student-1",
      "public class Solution { }",
      null,
    );
    submissionStore.storeSubmission(
      "code_swap_01",
      "student-2",
      "public class Solution { static int x = 1; }",
      null,
    );

    const summary = submissionStore.getSubmissionSummary("code_swap_01");

    expect(summary.activityId).toBe("code_swap_01");
    expect(summary.totalSubmissions).toBe(2);
    expect(summary.latestSubmissions).toHaveLength(2);
  });

  it("excludes the requester from peer solution previews", () => {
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
      3,
    );

    expect(peerSolutions.length).toBe(2);
    expect(peerSolutions.every((solution) => solution.label.startsWith("Peer"))).toBe(true);
  });

  it("returns a shared submission preview for a specific submitter", () => {
    const submissionStore = new CodeSubmissionStore();

    submissionStore.storeSubmission(
      "code_swap_01",
      "student-42",
      "public class Solution {\n  public static int[] swap(int a, int b) { return new int[] { b, a }; }\n}",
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
