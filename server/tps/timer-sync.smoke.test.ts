import { describe, expect, it } from "vitest";

import { createTestContext } from "../test-helpers/session-state-fixtures.js";

describe("timer synchronization smoke", () => {
  it("stores running timer state in the session snapshot", () => {
    const context = createTestContext();

    context.sessionStateManager.ensureActivityRegistered("code_swap_01", "code");

    const runningSnapshot = context.sessionStateManager.updateActivityTimer(
      "code_swap_01",
      "code",
      "start",
      90000,
    );

    expect(runningSnapshot.timer.running).toBe(true);
    expect(runningSnapshot.timer.durationMs).toBe(90000);
    expect(runningSnapshot.timer.endsAt).not.toBeNull();

    const sessionSnapshot = context.sessionStateManager.createSessionStateSnapshot();
    const activityState = sessionSnapshot.activities.find(
      (activity) => activity.activityId === "code_swap_01",
    );

    expect(activityState).toBeDefined();
    expect(activityState?.timer.running).toBe(true);
    expect(activityState?.timer.durationMs).toBe(90000);
  });

  it("stores stopped timer state with remaining time", () => {
    const context = createTestContext();

    context.sessionStateManager.ensureActivityRegistered("code_swap_01", "code");
    context.sessionStateManager.updateActivityTimer(
      "code_swap_01",
      "code",
      "start",
      60000,
    );

    const stoppedSnapshot = context.sessionStateManager.updateActivityTimer(
      "code_swap_01",
      "code",
      "stop",
    );

    expect(stoppedSnapshot.timer.running).toBe(false);
    expect(stoppedSnapshot.timer.remainingMs).not.toBeNull();
    expect(stoppedSnapshot.timer.durationMs).toBe(60000);
  });

  it("clears timer state completely", () => {
    const context = createTestContext();

    context.sessionStateManager.ensureActivityRegistered("code_swap_01", "code");
    context.sessionStateManager.updateActivityTimer(
      "code_swap_01",
      "code",
      "start",
      45000,
    );

    const clearedSnapshot = context.sessionStateManager.updateActivityTimer(
      "code_swap_01",
      "code",
      "clear",
    );

    expect(clearedSnapshot.timer.running).toBe(false);
    expect(clearedSnapshot.timer.durationMs).toBeNull();
    expect(clearedSnapshot.timer.remainingMs).toBeNull();
    expect(clearedSnapshot.timer.endsAt).toBeNull();
  });
});