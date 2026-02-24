import { ActivityPhase } from "../../src/shared/ws/tps.js";
import type { ActivityStateSnapshot, ActivityType } from "./activity-types.js";

interface ActivityRegistryEntry {
  activityId: string;
  type: ActivityType;
  createdAt: number;
  phase: ActivityPhase;
  phaseUpdatedAt: number | null;
  revealed: boolean;
  revealUpdatedAt: number | null;
}

export class ActivityRegistry {
  private readonly entriesByActivityId = new Map<
    string,
    ActivityRegistryEntry
  >();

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
      revealed: false,
      revealUpdatedAt: null,
    };

    this.entriesByActivityId.set(activityId, nextEntry);

    return this.toSnapshot(nextEntry);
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
        revealed: false,
        revealUpdatedAt: null,
      };

      this.entriesByActivityId.set(activityId, createdEntry);
      return this.toSnapshot(createdEntry);
    }

    existingEntry.phase = phase;
    existingEntry.phaseUpdatedAt = Date.now();

    return this.toSnapshot(existingEntry);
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

  private toSnapshot(entry: ActivityRegistryEntry): ActivityStateSnapshot {
    return {
      activityId: entry.activityId,
      type: entry.type,
      createdAt: entry.createdAt,
      phase: entry.phase,
      phaseUpdatedAt: entry.phaseUpdatedAt,
      revealState: {
        revealed: entry.revealed,
        updatedAt: entry.revealUpdatedAt,
      },
    };
  }
}
