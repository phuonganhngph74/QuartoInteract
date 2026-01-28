export type ActivityType = "quiz" | "poll" | "code";

export interface ActivityRevealStateSnapshot {
  revealed: boolean;
  updatedAt: number | null;
}

export interface ActivityStateSnapshot {
  activityId: string;
  type: ActivityType;
  createdAt: number;
  revealState: ActivityRevealStateSnapshot;
}
