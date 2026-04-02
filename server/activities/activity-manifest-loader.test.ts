import { describe, expect, it } from "vitest";

import { isActivityManifestDocument } from "../../src/shared/authoring/activity-schema.js";

describe("activity manifest schema", () => {
  it("accepts a valid manifest document", () => {
    const validManifest = {
      generatedAt: Date.now(),
      activities: [
        {
          activityId: "quiz_scope_variables",
          activityType: "quiz",
          title: "Scope quiz",
          slideLabel: "EP 1 · Quiz",
          prompt: "Which statement is correct?",
          revealMode: "teacher_controlled",
          options: [
            { value: "A", label: "Option A" },
            { value: "B", label: "Option B" },
          ],
        },
        {
          activityId: "code_arrays_swap",
          activityType: "code",
          title: "Swap exercise",
          slideLabel: "EP 2 · Code",
          prompt: "Swap the two values.",
          language: "java",
          starterFile: "src/slides/activities/code/swap/Starter.java",
          harnessFile: "src/slides/activities/code/swap/Harness.java",
          testsFile: "src/slides/activities/code/swap/tests.json",
          timeoutMs: 4000,
          peerPreviewLimit: 2,
        },
      ],
    };

    expect(isActivityManifestDocument(validManifest)).toBe(true);
  });

  it("rejects an invalid manifest document", () => {
    const invalidManifest = {
      generatedAt: Date.now(),
      activities: [
        {
          activityId: "bad_code_activity",
          activityType: "code",
          title: "Bad activity",
          slideLabel: "Broken",
          prompt: "Broken prompt",
          language: "java",
          timeoutMs: "4000",
        },
      ],
    };

    expect(isActivityManifestDocument(invalidManifest)).toBe(false);
  });
});