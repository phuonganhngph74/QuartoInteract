import { describe, expect, it } from "vitest";

import {
  getLectureActivityDefinition,
  getLectureCodeActivityDefinition,
  lectureActivityCatalog,
} from "./server-activity-catalog.js";

describe("lecture activity catalog", () => {
  it("contains the expected activity IDs", () => {
    expect(lectureActivityCatalog.map((definition) => definition.activityId)).toEqual([
      "quiz_scope_01",
      "code_swap_01",
      "poll_confidence_01",
    ]);
  });

  it("resolves a code activity definition correctly", () => {
    const definition = getLectureCodeActivityDefinition("code_swap_01");

    expect(definition).not.toBeNull();
    expect(definition?.activityType).toBe("code");
    expect(definition?.evaluation.tests.length).toBeGreaterThan(0);
    expect(definition?.peerPreviewLimit).toBe(2);
  });

  it("returns null for unknown activity IDs", () => {
    const definition = getLectureActivityDefinition("missing_activity");

    expect(definition).toBeNull();
  });

  it("stores unique activity IDs", () => {
    const uniqueIds = new Set(
      lectureActivityCatalog.map((definition) => definition.activityId),
    );

    expect(uniqueIds.size).toBe(lectureActivityCatalog.length);
  });
});