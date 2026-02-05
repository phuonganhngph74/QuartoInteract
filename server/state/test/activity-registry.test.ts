import { describe, expect, it } from "vitest";

import { ActivityRegistry } from "../activity-registry.js";

describe("ActivityRegistry", () => {
  it("creates a new activity snapshot when the activity is first registered", () => {
    const activityRegistry = new ActivityRegistry();

    const activitySnapshot = activityRegistry.ensureActivity(
      "quiz_scope_01",
      "quiz",
    );

    expect(activitySnapshot.activityId).toBe("quiz_scope_01");
    expect(activitySnapshot.type).toBe("quiz");
    expect(activitySnapshot.revealState.revealed).toBe(false);
    expect(activitySnapshot.revealState.updatedAt).toBeNull();
  });

  it("returns the existing activity when the same activity is registered again", () => {
    const activityRegistry = new ActivityRegistry();

    const firstSnapshot = activityRegistry.ensureActivity(
      "quiz_scope_01",
      "quiz",
    );
    const secondSnapshot = activityRegistry.ensureActivity(
      "quiz_scope_01",
      "quiz",
    );

    expect(secondSnapshot.activityId).toBe(firstSnapshot.activityId);
    expect(secondSnapshot.createdAt).toBe(firstSnapshot.createdAt);
  });

  it("updates the reveal state of an existing activity", () => {
    const activityRegistry = new ActivityRegistry();

    activityRegistry.ensureActivity("quiz_scope_01", "quiz");
    const updatedSnapshot = activityRegistry.setRevealState(
      "quiz_scope_01",
      "quiz",
      true,
    );

    expect(updatedSnapshot.revealState.revealed).toBe(true);
    expect(updatedSnapshot.revealState.updatedAt).not.toBeNull();
  });

  it("returns all activity snapshots sorted by creation order", () => {
    const activityRegistry = new ActivityRegistry();

    activityRegistry.ensureActivity("quiz_scope_01", "quiz");
    activityRegistry.ensureActivity("poll_confidence_01", "poll");

    const allActivitySnapshots = activityRegistry.getAllActivitySnapshots();

    expect(allActivitySnapshots).toHaveLength(2);
    expect(allActivitySnapshots.map((snapshot) => snapshot.activityId)).toEqual([
      "quiz_scope_01",
      "poll_confidence_01",
    ]);
  });
});