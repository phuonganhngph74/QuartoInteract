import type { ActivityType, UserRole } from "./base.js";
import { CodeActivityStateSummary } from "./code-editor.js";
import { PeerIdentityMode } from "./peer.js";
import { SessionPresenceStatePayload } from "./presence.js";
import { SharedSubmissionPreview } from "./share.js";
import { ActivityTimerStatePayload } from "./timer.js";
import { ActivityPhase } from "./tps.js";

export interface ConnectPayload {
  role: UserRole;
  lessonId: string;
  password?: string;
  displayName?: string;
}

export interface ConnectMessage {
  type: "connect";
  payload: ConnectPayload;
}

export interface ActivityStateSummary {
  activityId: string;
  type: ActivityType;
  createdAt: number;
  phase: ActivityPhase;
  phaseUpdatedAt: number | null;
  timer: ActivityTimerStatePayload;
  pinnedSubmission: SharedSubmissionPreview | null;
  pinnedSubmissionUpdatedAt: number | null;
  revealState: {
    revealed: boolean;
    updatedAt: number | null;
  };
}

export interface QuizActivityStateSummary {
  activityId: string;
  totalSubmissions: number;
  distribution: Record<string, number>;
  updatedAt: number;
}

export interface PollActivityStateSummary {
  activityId: string;
  totalSubmissions: number;
  distribution: Record<string, number>;
  updatedAt: number;
}

export interface ConnectAckMessage {
  type: "connect_ack";
  payload: {
    connectionId: string;
    role: UserRole;
    authenticatedAt: number;
  };
}

export interface ConnectErrorMessage {
  type: "connect_error";
  payload: {
    message: string;
  };
}

export interface StateSyncMessage {
  type: "state_sync";
  payload: {
    activities: ActivityStateSummary[];
    quizActivities: QuizActivityStateSummary[];
    pollActivities: PollActivityStateSummary[];
    codeActivities: CodeActivityStateSummary[];
    peerIdentityMode: PeerIdentityMode;
    sessionPresence: SessionPresenceStatePayload;
    serverTime: number;
  };
}

export function isConnectMessage(value: unknown): value is ConnectMessage {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const candidate = value as Partial<ConnectMessage>;

  if (candidate.type !== "connect") {
    return false;
  }

  if (typeof candidate.payload !== "object" || candidate.payload === null) {
    return false;
  }

  const payload = candidate.payload as Partial<ConnectPayload>;

  if (
    payload.role !== "student" &&
    payload.role !== "teacher" &&
    payload.role !== "teacher_slide"
  ) {
    return false;
  }

  if (typeof payload.lessonId !== "string" || payload.lessonId.length === 0) {
    return false;
  }

  if (payload.password !== undefined && typeof payload.password !== "string") {
    return false;
  }

  return true;
}
