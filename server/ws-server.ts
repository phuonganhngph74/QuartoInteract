import { randomUUID } from "node:crypto";
import type { Server as HttpServer } from "node:http";
import { WebSocket, WebSocketServer, type RawData } from "ws";

import { QuizService } from "./quiz/quiz-service.js";
import { QuizStore } from "./quiz/quiz-store.js";
import {
  isQuizAnswerMessage,
  isQuizRevealUpdateMessage,
  type QuizAggregateMessage,
  type QuizRevealStateMessage,
  type QuizSubmissionAckMessage,
} from "../src/shared/ws/quiz.js";

import {
  isConnectMessage,
  type ConnectAckMessage,
  type ConnectErrorMessage,
  type StateSyncMessage,
} from "../src/shared/ws/connect.js";
import { type UserRole } from "../src/shared/ws/base.js";

import { ActivityRegistry } from "./state/activity-registry.js";
import { SessionStateManager } from "./state/session-state-manager.js";
import { getResolvedCodeActivityDefinition } from "./activities/activity-manifest-loader.js";
import { PollStore } from "./poll/poll-store.js";
import { PollService } from "./poll/poll-service.js";
import {
  isPollAnswerMessage,
  type PollAggregateMessage,
  type PollSubmissionAckMessage,
} from "../src/shared/ws/poll.js";
import { CodeSubmissionStore } from "./code-editor/code-submission-store.js";
import { CodeSubmissionService } from "./code-editor/code-submission-service.js";
import { CodeExecutionService } from "./code-editor/code-execution-service.js";
import {
  type CodeResultMessage,
  type CodeSubmissionAckMessage,
  type CodeSubmissionUpdateMessage,
  isCodeRunMessage,
  isCodeSubmitMessage,
} from "../src/shared/ws/code-editor.js";
import {
  isPhaseUpdateMessage,
  type PhaseChangeMessage,
} from "../src/shared/ws/tps.js";
import {
  type PeerSolutionsMessage,
  type PeerIdentityModeStateMessage,
  isPeerIdentityModeUpdateMessage,
} from "../src/shared/ws/peer.js";
import { PeerIdentityManager } from "./peer/peer-identity-manager.js";
import {
  isTimerUpdateMessage,
  TimerStateMessage,
} from "../src/shared/ws/timer.js";
import {
  isPinSubmissionUpdateMessage,
  PinnedSubmissionStateMessage,
} from "../src/shared/ws/share.js";

import {
  isPeerVisibilityAllowedInPhase,
  isSharePinningAllowedInPhase,
  isStudentSubmissionAllowedInPhase,
} from "./tps/activity-phase-rules.js";
import { SessionPresenceStateMessage } from "../src/shared/ws/presence.js";

interface ConnectionContext {
  connectionId: string;
  role: UserRole;
  authenticatedAt: number;
  displayName: string | null;
}

interface WebSocketRuntimeConfig {
  teacherPassword: string;
}

type OutboundMessage =
  | ConnectAckMessage
  | ConnectErrorMessage
  | StateSyncMessage
  | QuizSubmissionAckMessage
  | QuizAggregateMessage
  | QuizRevealStateMessage
  | PollSubmissionAckMessage
  | PollAggregateMessage
  | CodeResultMessage
  | CodeSubmissionAckMessage
  | CodeSubmissionUpdateMessage
  | PhaseChangeMessage
  | PeerSolutionsMessage
  | PeerIdentityModeStateMessage
  | TimerStateMessage
  | PinnedSubmissionStateMessage
  | SessionPresenceStateMessage;

type TeacherBroadcastMessage =
  | QuizAggregateMessage
  | PollAggregateMessage
  | CodeSubmissionUpdateMessage;

const quizStore = new QuizStore();
const pollStore = new PollStore();
const codeSubmissionStore = new CodeSubmissionStore();

const quizService = new QuizService(quizStore);
const pollService = new PollService(pollStore);
const codeSubmissionService = new CodeSubmissionService(codeSubmissionStore);
const codeExecutionService = new CodeExecutionService();

const sessionStateManager = new SessionStateManager(
  new ActivityRegistry(),
  quizStore,
  pollStore,
  codeSubmissionStore,
);

const peerIdentityManager = new PeerIdentityManager();

export function createApplicationWebSocketServer(
  httpServer: HttpServer,
  config: WebSocketRuntimeConfig,
): WebSocketServer {
  const webSocketServer = new WebSocketServer({
    server: httpServer,
    path: "/ws",
  });

  const connectionContexts = new Map<WebSocket, ConnectionContext>();

  webSocketServer.on("connection", (socket: WebSocket) => {
    socket.on("message", async (rawMessage: RawData) => {
      const parsedMessage = tryParseJson(rawMessage.toString());
      const existingContext = connectionContexts.get(socket);

      if (!existingContext) {
        handleInitialConnectMessage(
          socket,
          parsedMessage,
          connectionContexts,
          config,
        );
        return;
      }

      if (isQuizAnswerMessage(parsedMessage)) {
        handleQuizAnswerMessage(
          socket,
          parsedMessage.payload.activityId,
          parsedMessage.payload.answer,
          existingContext,
          connectionContexts,
        );
        return;
      }

      if (isPollAnswerMessage(parsedMessage)) {
        handlePollAnswerMessage(
          socket,
          parsedMessage.payload.activityId,
          parsedMessage.payload.answer,
          existingContext,
          connectionContexts,
        );
        return;
      }

      if (isCodeRunMessage(parsedMessage)) {
        await handleCodeRunMessage(
          socket,
          parsedMessage.payload.activityId,
          parsedMessage.payload.code,
          existingContext,
        );
        return;
      }

      if (isCodeSubmitMessage(parsedMessage)) {
        await handleCodeSubmitMessage(
          socket,
          parsedMessage.payload.activityId,
          parsedMessage.payload.code,
          existingContext,
          connectionContexts,
        );
        return;
      }

      if (isPhaseUpdateMessage(parsedMessage)) {
        handlePhaseUpdateMessage(
          socket,
          parsedMessage.payload.activityId,
          parsedMessage.payload.activityType,
          parsedMessage.payload.phase,
          existingContext,
          connectionContexts,
        );
        return;
      }

      if (isPeerIdentityModeUpdateMessage(parsedMessage)) {
        handlePeerIdentityModeUpdateMessage(
          socket,
          parsedMessage.payload.mode,
          existingContext,
          connectionContexts,
        );
        return;
      }

      if (isTimerUpdateMessage(parsedMessage)) {
        handleTimerUpdateMessage(
          socket,
          parsedMessage.payload.activityId,
          parsedMessage.payload.activityType,
          parsedMessage.payload.action,
          parsedMessage.payload.durationMs,
          existingContext,
          connectionContexts,
        );
        return;
      }

      if (isQuizRevealUpdateMessage(parsedMessage)) {
        handleQuizRevealUpdateMessage(
          socket,
          parsedMessage.payload.activityId,
          parsedMessage.payload.revealed,
          existingContext,
          connectionContexts,
        );
        return;
      }

      if (isPinSubmissionUpdateMessage(parsedMessage)) {
        handlePinSubmissionUpdateMessage(
          socket,
          parsedMessage.payload.activityId,
          parsedMessage.payload.action,
          parsedMessage.payload.submittedId,
          existingContext,
          connectionContexts,
        );
        return;
      }

      sendMessage(socket, {
        type: "connect_error",
        payload: {
          message: "Unsupported WebSocket message type.",
        },
      });
    });

    socket.on("close", () => {
      connectionContexts.delete(socket);
      broadcastSessionPresenceToTeachers(connectionContexts);
    });
  });

  return webSocketServer;
}

function handleInitialConnectMessage(
  socket: WebSocket,
  parsedMessage: unknown,
  connectionContexts: Map<WebSocket, ConnectionContext>,
  config: WebSocketRuntimeConfig,
): void {
  if (!isConnectMessage(parsedMessage)) {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: "The first WebSocket message must be a valid connect message.",
      },
    });

    socket.close();
    return;
  }

  const requestedRole = parsedMessage.payload.role;
  const suppliedPassword = parsedMessage.payload.password;

  if (
    requestedRole === "teacher" &&
    suppliedPassword !== config.teacherPassword
  ) {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: "Teacher authentication failed.",
      },
    });

    socket.close();
    return;
  }

  const connectionContext: ConnectionContext = {
    connectionId: randomUUID(),
    role: requestedRole,
    authenticatedAt: Date.now(),
    displayName:
      requestedRole === "student"
        ? normalizeStudentDisplayName(
            parsedMessage.payload.displayName,
            parsedMessage.payload.role,
          )
        : null,
  };

  connectionContexts.set(socket, connectionContext);

  const connectAckMessage: ConnectAckMessage = {
    type: "connect_ack",
    payload: {
      connectionId: connectionContext.connectionId,
      role: connectionContext.role,
      authenticatedAt: connectionContext.authenticatedAt,
    },
  };

  const initialStateSyncMessage: StateSyncMessage = {
    type: "state_sync",
    payload: {
      ...sessionStateManager.createSessionStateSnapshot(),
      peerIdentityMode: peerIdentityManager.getMode(),
      sessionPresence: createSessionPresencePayload(connectionContexts),
    },
  };

  sendMessage(socket, connectAckMessage);
  sendMessage(socket, initialStateSyncMessage);

  broadcastSessionPresenceToTeachers(connectionContexts);

  syncPairPhasePeerSolutions(
    socket,
    connectionContext,
    connectionContexts,
    initialStateSyncMessage.payload.activities,
  );
}

function handleQuizAnswerMessage(
  socket: WebSocket,
  activityId: string,
  answer: string,
  connectionContext: ConnectionContext,
  connectionContexts: Map<WebSocket, ConnectionContext>,
): void {
  if (connectionContext.role !== "student") {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: "Only students may submit quiz answers.",
      },
    });
    return;
  }

  const activitySnapshot = sessionStateManager.ensureActivityRegistered(
    activityId,
    "quiz",
  );

  if (!isStudentSubmissionAllowedInPhase("quiz", activitySnapshot.phase)) {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: `Quiz answers cannot be submitted during the ${activitySnapshot.phase} phase.`,
      },
    });
    return;
  }

  const quizSubmissionResult = quizService.submitAnswer(
    activityId,
    connectionContext.connectionId,
    answer,
  );

  sendMessage(socket, quizSubmissionResult.submissionAckMessage);
  broadcastToTeachers(
    connectionContexts,
    quizSubmissionResult.quizAggregateMessage,
  );
}

function handleQuizRevealUpdateMessage(
  socket: WebSocket,
  activityId: string,
  revealed: boolean,
  connectionContext: ConnectionContext,
  connectionContexts: Map<WebSocket, ConnectionContext>,
) {
  if (connectionContext.role !== "teacher") {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: "Only teachers may update quiz reveal state.",
      },
    });
    return;
  }

  const updatedActivityState = sessionStateManager.updateActivityRevealState(
    activityId,
    "quiz",
    revealed,
  );

  const quizRevealStateMessage: QuizRevealStateMessage = {
    type: "quiz_reveal_state",
    payload: {
      activityId: updatedActivityState.activityId,
      revealed: updatedActivityState.revealState.revealed,
      updatedAt: updatedActivityState.revealState.updatedAt ?? Date.now(),
    },
  };
  broadcastToAll(connectionContexts, quizRevealStateMessage);
}

function handlePollAnswerMessage(
  socket: WebSocket,
  activityId: string,
  answer: string,
  connectionContext: ConnectionContext,
  connectionContexts: Map<WebSocket, ConnectionContext>,
) {
  if (connectionContext.role !== "student") {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: "Only students may submit poll answers.",
      },
    });
    return;
  }

  const activitySnapshot = sessionStateManager.ensureActivityRegistered(
    activityId,
    "poll",
  );

  if (!isStudentSubmissionAllowedInPhase("poll", activitySnapshot.phase)) {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: `Poll answers cannot be submitted during the ${activitySnapshot.phase} phase.`,
      },
    });
    return;
  }

  const pollSubmissionResult = pollService.submitAnswer(
    activityId,
    connectionContext.connectionId,
    answer,
  );

  sendMessage(socket, pollSubmissionResult.submissionAckMessage);
  broadcastToTeachers(
    connectionContexts,
    pollSubmissionResult.pollAggregateMessage,
  );
}

function handlePeerIdentityModeUpdateMessage(
  socket: WebSocket,
  mode: "anonymous" | "pseudonym",
  connectionContext: ConnectionContext,
  connectionContexts: Map<WebSocket, ConnectionContext>,
): void {
  if (connectionContext.role !== "teacher") {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: "Only teachers may update the peer identity mode.",
      },
    });
    return;
  }

  peerIdentityManager.updateMode(mode);

  const peerIdentityModeStateMessage: PeerIdentityModeStateMessage = {
    type: "peer_identity_mode_state",
    payload: {
      mode: peerIdentityManager.getMode(),
      updatedAt: peerIdentityManager.getUpdatedAt(),
    },
  };

  broadcastToAll(connectionContexts, peerIdentityModeStateMessage);

  const activitySnapshots =
    sessionStateManager.createSessionStateSnapshot().activities;

  for (const activitySnapshot of activitySnapshots) {
    if (
      activitySnapshot.type === "code" &&
      isPeerVisibilityAllowedInPhase("code", activitySnapshot.phase)
    ) {
      broadcastPeerSolutionsToStudents(
        connectionContexts,
        activitySnapshot.activityId,
      );
    }
  }
}

async function handleCodeRunMessage(
  socket: WebSocket,
  activityId: string,
  code: string,
  connectionContext: ConnectionContext,
): Promise<void> {
  if (connectionContext.role !== "student") {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: "Only students may run code.",
      },
    });
    return;
  }

  const activitySnapshot = sessionStateManager.ensureActivityRegistered(
    activityId,
    "code",
  );

  if (!isStudentSubmissionAllowedInPhase("code", activitySnapshot.phase)) {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: `Code cannot be run during the ${activitySnapshot.phase} phase.`,
      },
    });
    return;
  }

  const codeResultPayload = await codeExecutionService.runCode(
    activityId,
    code,
  );

  const codeResultMessage: CodeResultMessage = {
    type: "code_result",
    payload: codeResultPayload,
  };

  sendMessage(socket, codeResultMessage);
}

function handleTimerUpdateMessage(
  socket: WebSocket,
  activityId: string,
  activityType: "quiz" | "poll" | "code",
  action: "start" | "stop" | "clear",
  durationMs: number | undefined,
  connectionContext: ConnectionContext,
  connectionContexts: Map<WebSocket, ConnectionContext>,
) {
  if (connectionContext.role !== "teacher") {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: "Only teachers may control timers.",
      },
    });
    return;
  }

  const updatedActivityState = sessionStateManager.updateActivityTimer(
    activityId,
    activityType,
    action,
    durationMs,
  );

  const timerStateMesage: TimerStateMessage = {
    type: "timer_state",
    payload: {
      activityId: updatedActivityState.activityId,
      activityType: updatedActivityState.type,
      timer: updatedActivityState.timer,
    },
  };

  broadcastToAll(connectionContexts, timerStateMesage);
}

async function handleCodeSubmitMessage(
  socket: WebSocket,
  activityId: string,
  code: string,
  connectionContext: ConnectionContext,
  connectionContexts: Map<WebSocket, ConnectionContext>,
) {
  if (connectionContext.role !== "student") {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: "Only students may submit code.",
      },
    });
    return;
  }

  const activitySnapshot = sessionStateManager.ensureActivityRegistered(
    activityId,
    "code",
  );

  if (!isStudentSubmissionAllowedInPhase("code", activitySnapshot.phase)) {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: `Code cannot be submitted during the ${activitySnapshot.phase} phase.`,
      },
    });
    return;
  }

  const codeResultPayload = await codeExecutionService.runCode(
    activityId,
    code,
  );

  const submissionResult = codeSubmissionService.submitCode(
    activityId,
    connectionContext.connectionId,
    code,
    codeResultPayload,
  );
  sendMessage(socket, submissionResult.submissionAckMessage);
  broadcastToTeachers(
    connectionContexts,
    submissionResult.submissionUpdateMessage,
  );

  const currentActivitySnapshot =
    sessionStateManager.getActivitySnapshot(activityId);
  if (
    currentActivitySnapshot?.type === "code" &&
    isPeerVisibilityAllowedInPhase("code", currentActivitySnapshot.phase)
  ) {
    broadcastPeerSolutionsToStudents(connectionContexts, activityId);
  }
}

function handlePhaseUpdateMessage(
  socket: WebSocket,
  activityId: string,
  activityType: "quiz" | "poll" | "code",
  phase: "INACTIVE" | "THINK" | "PAIR" | "SHARE" | "DONE",
  connectionContext: ConnectionContext,
  connectionContexts: Map<WebSocket, ConnectionContext>,
) {
  if (connectionContext.role !== "teacher") {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: "Only teachers may update activity phases.",
      },
    });
    return;
  }

  const currentSnapshot = sessionStateManager.ensureActivityRegistered(
    activityId,
    activityType,
  );

  if (!isValidPhaseTransition(currentSnapshot.phase, phase)) {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: `Invalid phase transition from ${currentSnapshot.phase} to ${phase}.`,
      },
    });
    return;
  }

  const updatedActivityState = sessionStateManager.updateActivityPhase(
    activityId,
    activityType,
    phase,
  );

  const phaseChangeMessage: PhaseChangeMessage = {
    type: "phase_change",
    payload: {
      activityId: updatedActivityState.activityId,
      activityType: updatedActivityState.type,
      phase: updatedActivityState.phase,
      changedAt: updatedActivityState.phaseUpdatedAt ?? Date.now(),
    },
  };

  broadcastToAll(connectionContexts, phaseChangeMessage);

  if (
    activityType === "code" &&
    isPeerVisibilityAllowedInPhase("code", phase)
  ) {
    broadcastPeerSolutionsToStudents(connectionContexts, activityId);
  }

  if (activityType === "code" && phase !== "SHARE") {
    const updatedPinnedSubmissionState =
      sessionStateManager.updatePinnedSubmission(activityId, "code", null);

    const pinnedSubmissionStateMessage: PinnedSubmissionStateMessage = {
      type: "pinned_submission_state",
      payload: {
        activityId: updatedPinnedSubmissionState.activityId,
        pinnedSubmission: null,
        updatedAt:
          updatedPinnedSubmissionState.pinnedSubmissionUpdatedAt ?? Date.now(),
      },
    };

    broadcastToAll(connectionContexts, pinnedSubmissionStateMessage);
  }
}

function handlePinSubmissionUpdateMessage(
  socket: WebSocket,
  activityId: string,
  action: "pin" | "clear",
  submittedId: string | null,
  connectionContext: ConnectionContext,
  connectionContexts: Map<WebSocket, ConnectionContext>,
) {
  if (connectionContext.role !== "teacher") {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: "Only teachers may pin or clear shared submissions.",
      },
    });
    return;
  }

  const activitySnapshot = sessionStateManager.ensureActivityRegistered(
    activityId,
    "code",
  );

  if (!isSharePinningAllowedInPhase("code", activitySnapshot.phase)) {
    sendMessage(socket, {
      type: "connect_error",
      payload: {
        message: `Submissions cannot be pinned or cleared during the ${activitySnapshot.phase} phase.`,
      },
    });
    return;
  }

  let pinnedSubmission = null;

  if (action === "pin") {
    pinnedSubmission = codeSubmissionStore.getSharedSubmissionPreview(
      activityId,
      submittedId ?? "",
    );

    if (!pinnedSubmission) {
      sendMessage(socket, {
        type: "connect_error",
        payload: {
          message: "The specified submission to pin does not exist.",
        },
      });
      return;
    }
  }

  const updatedActivityState = sessionStateManager.updatePinnedSubmission(
    activityId,
    "code",
    pinnedSubmission,
  );
  const pinnedSubmissionStateMessage: PinnedSubmissionStateMessage = {
    type: "pinned_submission_state",
    payload: {
      activityId: updatedActivityState.activityId,
      pinnedSubmission: updatedActivityState.pinnedSubmission,
      updatedAt: updatedActivityState.pinnedSubmissionUpdatedAt ?? Date.now(),
    },
  };

  broadcastToAll(connectionContexts, pinnedSubmissionStateMessage);
}

function tryParseJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function sendMessage(socket: WebSocket, message: OutboundMessage) {
  socket.send(JSON.stringify(message));
}

function isValidPhaseTransition(
  currentPhase: "INACTIVE" | "THINK" | "PAIR" | "SHARE" | "DONE",
  nextPhase: "INACTIVE" | "THINK" | "PAIR" | "SHARE" | "DONE",
): boolean {
  const validTransitions: Record<
    "INACTIVE" | "THINK" | "PAIR" | "SHARE" | "DONE",
    Array<"INACTIVE" | "THINK" | "PAIR" | "SHARE" | "DONE">
  > = {
    INACTIVE: ["THINK"],
    THINK: ["PAIR", "INACTIVE", "DONE"],
    PAIR: ["SHARE", "THINK", "DONE"],
    SHARE: ["DONE", "THINK"],
    DONE: ["THINK"],
  };

  return validTransitions[currentPhase].includes(nextPhase);
}

function broadcastToTeachers(
  connectionContexts: Map<WebSocket, ConnectionContext>,
  message: TeacherBroadcastMessage,
) {
  for (const [socket, context] of connectionContexts.entries()) {
    if (context.role !== "teacher") {
      continue;
    }

    sendMessage(socket, message);
  }
}

function broadcastToAll(
  connectionContexts: Map<WebSocket, ConnectionContext>,
  message:
    | QuizRevealStateMessage
    | PhaseChangeMessage
    | PeerIdentityModeStateMessage
    | TimerStateMessage
    | PinnedSubmissionStateMessage,
): void {
  for (const socket of connectionContexts.keys()) {
    sendMessage(socket, message);
  }
}

function syncPairPhasePeerSolutions(
  socket: WebSocket,
  connectionContext: ConnectionContext,
  connectionContexts: Map<WebSocket, ConnectionContext>,
  activities: Array<{
    activityId: string;
    type: "quiz" | "poll" | "code";
    phase: "INACTIVE" | "THINK" | "PAIR" | "SHARE" | "DONE";
  }>,
) {
  if (connectionContext.role !== "student") {
    return;
  }

  for (const activity of activities) {
    if (activity.type !== "code" || activity.phase !== "PAIR") {
      continue;
    }

    sendMessage(
      socket,
      createPeerSolutionsMessage(
        activity.activityId,
        connectionContext.connectionId,
        connectionContexts,
      ),
    );
  }
}

function broadcastPeerSolutionsToStudents(
  connectionContexts: Map<WebSocket, ConnectionContext>,
  activityId: string,
): void {
  for (const [socket, connectionContext] of connectionContexts.entries()) {
    if (connectionContext.role !== "student") {
      continue;
    }

    sendMessage(
      socket,
      createPeerSolutionsMessage(
        activityId,
        connectionContext.connectionId,
        connectionContexts,
      ),
    );
  }
}

function createPeerSolutionsMessage(
  activityId: string,
  requesterConnectionId: string,
  connectionContexts: Map<WebSocket, ConnectionContext>,
): PeerSolutionsMessage {
  const codeActivityDefinition = getResolvedCodeActivityDefinition(activityId);
  const peerPreviewLimit = codeActivityDefinition?.peerPreviewLimit ?? 2;

  return {
    type: "peer_solutions",
    payload: {
      activityId,
      solutions: codeSubmissionStore.getPeerSolutionPreviews(
        activityId,
        requesterConnectionId,
        {
          mode: peerIdentityManager.getMode(),
          resolvePseudonym: (connectionId) =>
            resolvePeerDisplayName(connectionId, connectionContexts),
          limit: peerPreviewLimit,
        },
      ),
      generatedAt: Date.now(),
    },
  };
}

function normalizeStudentDisplayName(
  rawDisplayName: string | undefined,
  role: "student" | "teacher",
): string | null {
  if (role !== "student") {
    return null;
  }

  const trimmedValue = rawDisplayName?.trim() ?? "";

  if (!trimmedValue) {
    return createFallbackDisplayName();
  }

  const sanitizedValue = trimmedValue.replace(/\s+/g, " ").slice(0, 24);

  return sanitizedValue || createFallbackDisplayName();
}

function createFallbackDisplayName(): string {
  return `student-${Math.random().toString(36).slice(2, 6)}`;
}

function resolvePeerDisplayName(
  connectionId: string,
  connectionContexts: Map<WebSocket, ConnectionContext>,
): string {
  for (const connectionContext of connectionContexts.values()) {
    if (connectionContext.connectionId === connectionId) {
      return (
        connectionContext.displayName ?? `student-${connectionId.slice(0, 4)}`
      );
    }
  }

  return `student-${connectionId.slice(0, 4)}`;
}

function broadcastSessionPresenceToTeachers(
  connectionContexts: Map<WebSocket, ConnectionContext>,
): void {
  const sessionPresenceStateMessage: SessionPresenceStateMessage = {
    type: "session_presence_state",
    payload: createSessionPresencePayload(connectionContexts),
  };

  for (const [socket, connectionContext] of connectionContexts.entries()) {
    if (connectionContext.role !== "teacher") {
      continue;
    }

    sendMessage(socket, sessionPresenceStateMessage);
  }
}

function createSessionPresencePayload(
  connectionContexts: Map<WebSocket, ConnectionContext>,
): SessionPresenceStateMessage["payload"] {
  let studentCount = 0;
  let teacherCount = 0;
  for (const connectionContext of connectionContexts.values()) {
    if (connectionContext.role === "student") {
      studentCount += 1;
      continue;
    }

    teacherCount += 1;
  }

  return {
    studentCount,
    teacherCount,
    updatedAt: Date.now(),
  };
}
