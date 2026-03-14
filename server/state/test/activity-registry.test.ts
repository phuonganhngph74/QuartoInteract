import { describe, expect, it } from "vitest";

import { ActivityRegistry } from "../activity-registry.js";

describe("ActivityRegistry", () => {
  it("creates a new activity snapshot with default phase and empty timer state", () => {
    const activityRegistry = new ActivityRegistry();

    const activitySnapshot = activityRegistry.ensureActivity(
      "quiz_scope_01",
      "quiz",
    );

    expect(activitySnapshot.activityId).toBe("quiz_scope_01");
    expect(activitySnapshot.type).toBe("quiz");
    expect(activitySnapshot.phase).toBe("INACTIVE");
    expect(activitySnapshot.phaseUpdatedAt).toBeNull();
    expect(activitySnapshot.timer.running).toBe(false);
    expect(activitySnapshot.timer.durationMs).toBeNull();
    expect(activitySnapshot.revealState.revealed).toBe(false);
    expect(activitySnapshot.pinnedSubmission).toBeNull();
  });

  it("updates the phase of an existing activity", () => {
    const activityRegistry = new ActivityRegistry();

    activityRegistry.ensureActivity("code_swap_01", "code");
    const updatedSnapshot = activityRegistry.setPhase(
      "code_swap_01",
      "code",
      "PAIR",
    );

    expect(updatedSnapshot.phase).toBe("PAIR");
    expect(updatedSnapshot.phaseUpdatedAt).not.toBeNull();
  });

  it("starts, stops, and clears the timer state", () => {
    const activityRegistry = new ActivityRegistry();

    activityRegistry.ensureActivity("code_swap_01", "code");

    const startedSnapshot = activityRegistry.updateTimer(
      "code_swap_01",
      "code",
      "start",
      90000,
    );

    expect(startedSnapshot.timer.running).toBe(true);
    expect(startedSnapshot.timer.durationMs).toBe(90000);
    expect(startedSnapshot.timer.endsAt).not.toBeNull();

    const stoppedSnapshot = activityRegistry.updateTimer(
      "code_swap_01",
      "code",
      "stop",
    );

    expect(stoppedSnapshot.timer.running).toBe(false);
    expect(stoppedSnapshot.timer.remainingMs).not.toBeNull();

    const clearedSnapshot = activityRegistry.updateTimer(
      "code_swap_01",
      "code",
      "clear",
    );

    expect(clearedSnapshot.timer.running).toBe(false);
    expect(clearedSnapshot.timer.durationMs).toBeNull();
    expect(clearedSnapshot.timer.remainingMs).toBeNull();
    expect(clearedSnapshot.timer.endsAt).toBeNull();
  });

  it("stores a pinned submission preview for share phase", () => {
    const activityRegistry = new ActivityRegistry();

    activityRegistry.ensureActivity("code_swap_01", "code");
    activityRegistry.setPhase("code_swap_01", "code", "SHARE");

    const updatedSnapshot = activityRegistry.updatePinnedSubmission(
      "code_swap_01",
      "code",
      {
        submittedId: "student-42",
        submittedAt: 123456,
        codePreview: "public class Solution {}",
      },
    );

    expect(updatedSnapshot.pinnedSubmission?.submittedId).toBe("student-42");
    expect(updatedSnapshot.pinnedSubmissionUpdatedAt).not.toBeNull();
  });

  it("resets reveal state when re-entering THINK phase", () => {
    const activityRegistry = new ActivityRegistry();

    activityRegistry.ensureActivity("quiz_scope_01", "quiz");
    activityRegistry.setRevealState("quiz_scope_01", "quiz", true);

    const thinkSnapshot = activityRegistry.setPhase(
      "quiz_scope_01",
      "quiz",
      "THINK",
    );

    expect(thinkSnapshot.phase).toBe("THINK");
    expect(thinkSnapshot.revealState.revealed).toBe(false);
  });

  it("clears pinned submission and timer when moving to DONE", () => {
    const activityRegistry = new ActivityRegistry();

    activityRegistry.ensureActivity("code_swap_01", "code");
    activityRegistry.updateTimer("code_swap_01", "code", "start", 60000);
    activityRegistry.updatePinnedSubmission("code_swap_01", "code", {
      submittedId: "student-1",
      submittedAt: 123,
      codePreview: "public class Solution {}",
    });

    const doneSnapshot = activityRegistry.setPhase(
      "code_swap_01",
      "code",
      "DONE",
    );

    expect(doneSnapshot.phase).toBe("DONE");
    expect(doneSnapshot.timer.running).toBe(false);
    expect(doneSnapshot.timer.durationMs).toBeNull();
    expect(doneSnapshot.pinnedSubmission).toBeNull();
  });

  it("normalizes an expired running timer when reading a snapshot", async () => {
    const activityRegistry = new ActivityRegistry();

    activityRegistry.ensureActivity("code_swap_01", "code");
    activityRegistry.updateTimer("code_swap_01", "code", "start", 1);

    await new Promise((resolve) => setTimeout(resolve, 10));

    const snapshot = activityRegistry.getActivitySnapshot("code_swap_01");

    expect(snapshot).not.toBeNull();
    expect(snapshot?.timer.running).toBe(false);
    expect(snapshot?.timer.remainingMs).toBe(0);
    expect(snapshot?.timer.endsAt).toBeNull();
  });

  it("returns all activity snapshots sorted by creation order", () => {
    const activityRegistry = new ActivityRegistry();

    activityRegistry.ensureActivity("quiz_scope_01", "quiz");
    activityRegistry.ensureActivity("poll_confidence_01", "poll");
    activityRegistry.ensureActivity("code_swap_01", "code");

    const allActivitySnapshots = activityRegistry.getAllActivitySnapshots();

    expect(allActivitySnapshots.map((snapshot) => snapshot.activityId)).toEqual([
      "quiz_scope_01",
      "poll_confidence_01",
      "code_swap_01",
    ]);
  });
});
