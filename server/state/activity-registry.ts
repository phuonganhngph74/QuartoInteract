import { SharedSubmissionPreview } from "../../src/shared/ws/share.js";
import {
  ActivityTimerStatePayload,
  TimerAction,
} from "../../src/shared/ws/timer.js";
import { ActivityPhase } from "../../src/shared/ws/tps.js";
import type { ActivityStateSnapshot, ActivityType } from "./activity-types.js";

interface ActivityRegistryEntry {
  activityId: string;
  type: ActivityType;
  createdAt: number;
  phase: ActivityPhase;
  phaseUpdatedAt: number | null;
  timer: ActivityTimerStatePayload;
  pinnedSubmission: SharedSubmissionPreview | null;
  pinnedSubmissionUpdatedAt: number | null;
  revealed: boolean;
  revealUpdatedAt: number | null;
}

export class ActivityRegistry {
  private readonly entriesByActivityId = new Map<
    string,
    ActivityRegistryEntry
  >();

  resetActivity(activityId: string): ActivityStateSnapshot | null {
    const existingEntry = this.entriesByActivityId.get(activityId);

    if (!existingEntry) {
      return null;
    }

    resetEntry(existingEntry);
    return this.toSnapshot(existingEntry);
  }

  resetAllActivities(): ActivityStateSnapshot[] {
    const updatedEntries = Array.from(this.entriesByActivityId.values());

    for (const entry of updatedEntries) {
      resetEntry(entry);
    }

    return updatedEntries
      .map((entry) => this.toSnapshot(entry))
      .sort((left, right) => left.createdAt - right.createdAt);
  }

  ensureActivity(
    activityId: string,
    type: ActivityType,
  ): ActivityStateSnapshot {
    const existingEntry = this.entriesByActivityId.get(activityId);
    if (existingEntry) {
      return this.toSnapshot(existingEntry);
    }

    const nextEntry: ActivityRegistryEntry = {
      activityId,
      type,
      createdAt: Date.now(),
      phase: "INACTIVE",
      phaseUpdatedAt: null,
      timer: createEmptyTimerState(),
      pinnedSubmission: null,
      pinnedSubmissionUpdatedAt: null,
      revealed: false,
      revealUpdatedAt: null,
    };

    this.entriesByActivityId.set(activityId, nextEntry);

    return this.toSnapshot(nextEntry);
  }

  getActivitySnapshot(activityId: string): ActivityStateSnapshot | null {
    const existingEntry = this.entriesByActivityId.get(activityId);
    if (!existingEntry) {
      return null;
    }
    return this.toSnapshot(existingEntry);
  }

  getAllActivitySnapshots(): ActivityStateSnapshot[] {
    return Array.from(this.entriesByActivityId.values())
      .map((entry) => this.toSnapshot(entry))
      .sort((left, right) => left.createdAt - right.createdAt);
  }

  setRevealState(
    activityId: string,
    type: ActivityType,
    revealed: boolean,
  ): ActivityStateSnapshot {
    const existingEntry = this.entriesByActivityId.get(activityId);
    if (!existingEntry) {
      const createdEntry: ActivityRegistryEntry = {
        activityId,
        type,
        createdAt: Date.now(),
        phase: "INACTIVE",
        phaseUpdatedAt: null,
        timer: createEmptyTimerState(),
        pinnedSubmission: null,
        pinnedSubmissionUpdatedAt: null,
        revealed,
        revealUpdatedAt: Date.now(),
      };

      this.entriesByActivityId.set(activityId, createdEntry);
      return this.toSnapshot(createdEntry);
    }

    existingEntry.revealed = revealed;
    existingEntry.revealUpdatedAt = Date.now();

    return this.toSnapshot(existingEntry);
  }

  setPhase(
    activityId: string,
    type: ActivityType,
    phase: ActivityPhase,
  ): ActivityStateSnapshot {
    const existingEntry = this.entriesByActivityId.get(activityId);

    if (!existingEntry) {
      const createdEntry: ActivityRegistryEntry = {
        activityId,
        type,
        createdAt: Date.now(),
        phase,
        phaseUpdatedAt: Date.now(),
        timer: createEmptyTimerState(),
        pinnedSubmission: null,
        pinnedSubmissionUpdatedAt: null,
        revealed: false,
        revealUpdatedAt: null,
      };

      this.entriesByActivityId.set(activityId, createdEntry);
      return this.toSnapshot(createdEntry);
    }

    existingEntry.phase = phase;
    existingEntry.phaseUpdatedAt = Date.now();

    applyPhaseTransitionSideEffects(existingEntry, phase);

    return this.toSnapshot(existingEntry);
  }

  updateTimer(
    activityId: string,
    type: ActivityType,
    action: TimerAction,
    durationMs?: number,
  ): ActivityStateSnapshot {
    const existingEntry =
      this.entriesByActivityId.get(activityId) ??
      this.createActivityEntry(activityId, type);
    existingEntry.timer = applyTimerAction(
      existingEntry.timer,
      action,
      durationMs,
    );

    this.entriesByActivityId.set(activityId, existingEntry);
    return this.toSnapshot(existingEntry);
  }

  updatePinnedSubmission(
    activityId: string,
    type: ActivityType,
    pinnedSubmission: SharedSubmissionPreview | null,
  ): ActivityStateSnapshot {
    const existingEntry =
      this.entriesByActivityId.get(activityId) ??
      this.createActivityEntry(activityId, type);
    existingEntry.pinnedSubmission = pinnedSubmission;
    existingEntry.pinnedSubmissionUpdatedAt = Date.now();

    this.entriesByActivityId.set(activityId, existingEntry);
    return this.toSnapshot(existingEntry);
  }

  private toSnapshot(entry: ActivityRegistryEntry): ActivityStateSnapshot {
    normalizeEntryForSnapshot(entry);
    return {
      activityId: entry.activityId,
      type: entry.type,
      createdAt: entry.createdAt,
      phase: entry.phase,
      phaseUpdatedAt: entry.phaseUpdatedAt,
      timer: entry.timer,
      pinnedSubmission: entry.pinnedSubmission,
      pinnedSubmissionUpdatedAt: entry.pinnedSubmissionUpdatedAt,
      revealState: {
        revealed: entry.revealed,
        updatedAt: entry.revealUpdatedAt,
      },
    };
  }

  private createActivityEntry(
    activityId: string,
    type: ActivityType,
  ): ActivityRegistryEntry {
    return {
      activityId,
      type,
      createdAt: Date.now(),
      phase: "INACTIVE",
      phaseUpdatedAt: null,
      timer: createEmptyTimerState(),
      pinnedSubmission: null,
      pinnedSubmissionUpdatedAt: null,
      revealed: false,
      revealUpdatedAt: null,
    };
  }
}

function createEmptyTimerState(): ActivityTimerStatePayload {
  return {
    running: false,
    durationMs: null,
    remainingMs: null,
    startedAt: null,
    endsAt: null,
    updatedAt: null,
  };
}

function applyTimerAction(
  currentTimer: ActivityTimerStatePayload,
  action: TimerAction,
  durationMs?: number,
): ActivityTimerStatePayload {
  const now = Date.now();

  if (action === "clear") {
    return {
      running: false,
      durationMs: null,
      remainingMs: null,
      startedAt: null,
      endsAt: null,
      updatedAt: now,
    };
  }

  if (action === "start") {
    const normalizedDurationMs =
      typeof durationMs === "number" && durationMs > 0
        ? durationMs
        : (currentTimer.remainingMs ?? currentTimer.durationMs ?? 60000);
    return {
      running: true,
      durationMs: normalizedDurationMs,
      remainingMs: normalizedDurationMs,
      startedAt: now,
      endsAt: now + normalizedDurationMs,
      updatedAt: now,
    };
  }

  if (action === "stop") {
    const remainingMs =
      currentTimer.running && currentTimer.endsAt
        ? Math.max(0, currentTimer.endsAt - now)
        : (currentTimer.remainingMs ?? currentTimer.durationMs ?? null);
    return {
      running: false,
      durationMs: currentTimer.durationMs,
      remainingMs,
      startedAt: currentTimer.startedAt,
      endsAt: null,
      updatedAt: now,
    };
  }
  return currentTimer;
}

function applyPhaseTransitionSideEffects(
  entry: ActivityRegistryEntry,
  nextPhase: ActivityPhase,
) {
  const now = Date.now();

  if (nextPhase === "THINK") {
    entry.revealed = false;
    entry.revealUpdatedAt = now;
  }

  if (nextPhase !== "SHARE") {
    entry.pinnedSubmission = null;
    entry.pinnedSubmissionUpdatedAt = now;
  }

  if (nextPhase === "DONE" || nextPhase === "INACTIVE") {
    entry.timer = {
      running: false,
      durationMs: null,
      remainingMs: null,
      startedAt: null,
      endsAt: null,
      updatedAt: now,
    };
  }
}

function normalizeEntryForSnapshot(entry: ActivityRegistryEntry) {
  const now = Date.now();

  if (
    entry.timer.running &&
    entry.timer.endsAt !== null &&
    entry.timer.endsAt <= now
  ) {
    entry.timer = {
      running: false,
      durationMs: entry.timer.durationMs,
      remainingMs: 0,
      startedAt: entry.timer.startedAt,
      endsAt: null,
      updatedAt: now,
    };
  }

  if (entry.phase !== "SHARE" && entry.pinnedSubmission !== null) {
    entry.pinnedSubmission = null;
    entry.pinnedSubmissionUpdatedAt = now;
  }
}

function resetEntry(entry: ActivityRegistryEntry) {
  entry.phase = "INACTIVE";
  entry.phaseUpdatedAt = null;
  entry.timer = createEmptyTimerState();
  entry.pinnedSubmission = null;
  entry.pinnedSubmissionUpdatedAt = null;
  entry.revealed = false;
  entry.revealUpdatedAt = null;
}
