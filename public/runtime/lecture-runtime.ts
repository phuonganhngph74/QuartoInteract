import {
  CodeResultMessage,
  CodeSubmissionAckMessage,
} from "../../src/shared/ws/code-editor.js";
import {
  ActivityStateSummary,
  ConnectAckMessage,
  ConnectErrorMessage,
  StateSyncMessage,
} from "../../src/shared/ws/connect.js";
import {
  PeerIdentityModeStateMessage,
  PeerSolutionsMessage,
} from "../../src/shared/ws/peer.js";
import { PollSubmissionAckMessage } from "../../src/shared/ws/poll.js";
import type { PollAggregateMessage } from "../../src/shared/ws/poll.js";
import {
  QuizRevealStateMessage,
  QuizSubmissionAckMessage,
} from "../../src/shared/ws/quiz.js";
import { PinnedSubmissionStateMessage } from "../../src/shared/ws/share.js";
import { TimerStateMessage } from "../../src/shared/ws/timer.js";
import { PhaseChangeMessage } from "../../src/shared/ws/tps.js";
import {
  handleCodeResultMessage,
  registerCodeEditorController,
} from "./code-editor/code-editor-controler.js";
import {
  findCodeEditorBindings,
  updateCodeEditorStatus,
} from "./code-editor/code-editor-dom.js";
import { CodeMirrorEditorAdapterFactory } from "./code-editor/codemirror-adapter.js";
import {
  hidePeerSolutions,
  renderPeerSolutions,
} from "./code-editor/peer-solutions-view.js";
import { registerPollControler } from "./poll/poll-controller.js";
import { findPollBindings, updatePollStatus } from "./poll/poll-dom.js";
import { registerQuizController } from "./quiz/quiz-controller.js";
import { findQuizBindings, updateQuizStatus } from "./quiz/quiz-dom.js";
import { applyQuizRevealState } from "./quiz/quiz-reveal-view.js";
import { applyActivityPhase } from "./tps/phase-banner.js";
import {
  applyActivityTimerState,
  hideActivityTimer,
} from "./tps/timer-display.js";
import {
  applyPinnedSubmissionState,
  hidePinnedSubmission,
} from "./code-editor/share-artifact-view.js";
import { validateRenderedActivityContract } from "./activity-contract-validation.js";
import { getLessonRouteInfo } from "./lesson-path.js";
import {
  initializeTeacherSlideRuntime,
  renderTeacherPinnedSubmission,
  renderTeacherSlidePollAggregate,
} from "./teacher-slide-runtime.js";

type StudentServerMessage =
  | ConnectAckMessage
  | ConnectErrorMessage
  | QuizSubmissionAckMessage
  | QuizRevealStateMessage
  | PollSubmissionAckMessage
  | PollAggregateMessage
  | CodeResultMessage
  | CodeSubmissionAckMessage
  | PeerSolutionsMessage
  | PeerIdentityModeStateMessage
  | PinnedSubmissionStateMessage
  | TimerStateMessage
  | PhaseChangeMessage
  | StateSyncMessage;

let studentSocket: WebSocket | null = null;

initializeLectureRuntime();

function initializeLectureRuntime(): void {
  applyLectureModeCssHooks();
  void validateRenderedActivityContract();

  if (isTeacherSlideMode()) {
    initializeTeacherSlideRuntime();
  }

  attachConnectionBadge();
  connectStudentSocket();
  applyDefaultInactiveState();

  registerQuizController({
    getSocket: () => studentSocket,
  });

  registerPollControler({
    getSocket: () => studentSocket,
  });

  registerCodeEditorController({
    getSocket: () => studentSocket,
    editorAdapterFactory: new CodeMirrorEditorAdapterFactory(),
  });
}

function applyDefaultInactiveState() {
  const activityIds = new Set<string>();

  for (const quizBinding of findQuizBindings()) {
    activityIds.add(quizBinding.activityId);
  }

  for (const pollBinding of findPollBindings()) {
    activityIds.add(pollBinding.activityId);
  }

  for (const codeBinding of findCodeEditorBindings()) {
    activityIds.add(codeBinding.activityId);
  }

  for (const activityId of activityIds) {
    applyActivityPhase(activityId, "INACTIVE");
  }
}

function connectStudentSocket() {
  if (
    studentSocket &&
    (studentSocket.readyState === WebSocket.OPEN ||
      studentSocket.readyState === WebSocket.CONNECTING)
  ) {
    updateConnectionBadge("Student socket already connected.", "connected");
    return;
  }

  updateConnectionBadge("Connecting student socket...", "pending");

  const webSocketProtocol =
    window.location.protocol === "https:" ? "wss" : "ws";
  const webSocketUrl = `${webSocketProtocol}://${window.location.host}/ws`;

  const socket = new WebSocket(webSocketUrl);
  studentSocket = socket;

  socket.addEventListener("open", () => {
    console.log(
      "[QuartoInteract] Student WebSocket connection opened. Sending authentication message...",
    );

    const lessonRouteInfo = getLessonRouteInfo();

    socket.send(
      JSON.stringify({
        type: "connect",
        payload: {
          role:
            lessonRouteInfo.viewMode === "teacher_slide"
              ? "teacher_slide"
              : "student",
          lessonId: lessonRouteInfo.lessonId,
          displayName:
            lessonRouteInfo.viewMode === "student_lecture"
              ? getOrCreateStudentDisplayName()
              : undefined,
        },
      }),
    );
  });

  socket.addEventListener("message", (event: MessageEvent<string>) => {
    console.log("[QuartoInteract] Student message received:", event.data);

    const parsedMessage = tryParseServerMessage(event.data);
    if (!parsedMessage) {
      updateConnectionBadge("Invalid server message", "error");
      return;
    }

    handleStudentServerMessage(parsedMessage);
  });

  socket.addEventListener("close", () => {
    console.log("[QuartoInteract] Student WebSocket connection closed.");
    updateConnectionBadge("Connection closed", "error");
    studentSocket = null;
  });

  socket.addEventListener("error", (event) => {
    console.error("[QuartoInteract] Student WebSocket error:", event);
    updateConnectionBadge("WebSocket error", "error");
  });
}

function handleStudentServerMessage(message: StudentServerMessage) {
  if (message.type === "connect_ack") {
    updateConnectionBadge(`Connected as ${message.payload.role}`, "connected");
    return;
  }

  if (message.type === "connect_error") {
    updateConnectionBadge(message.payload.message, "error");
    return;
  }

  if (message.type === "quiz_submission_ack") {
    const matchingQuizBinding = findQuizBindings().find(
      (binding) => binding.activityId === message.payload.activityId,
    );

    if (matchingQuizBinding) {
      updateQuizStatus(
        matchingQuizBinding,
        `Submitted answer: ${message.payload.answer}`,
      );
    }
    return;
  }

  if (message.type === "poll_submission_ack") {
    const matchingPollBinding = findPollBindings().find(
      (binding) => binding.activityId === message.payload.activityId,
    );

    if (matchingPollBinding) {
      updatePollStatus(
        matchingPollBinding,
        `Submitted answer: ${message.payload.answer}`,
      );
    }
    return;
  }

  if (message.type === "poll_aggregate") {
    if (isTeacherSlideMode()) {
      renderTeacherSlidePollAggregate(message);
    }

    return;
  }

  if (message.type === "code_submission_ack") {
    const matchingCodeBinding = findCodeEditorBindings().find(
      (binding) => binding.activityId === message.payload.activityId,
    );
    if (matchingCodeBinding) {
      updateCodeEditorStatus(
        matchingCodeBinding,
        "Code submitted to the teacher",
      );
    }
    return;
  }

  if (message.type === "code_result") {
    handleCodeResultMessage(message);
    return;
  }

  if (message.type === "peer_solutions") {
    renderPeerSolutions(message);
    return;
  }

  if (message.type === "pinned_submission_state") {
    applyPinnedSubmissionState(
      message.payload.activityId,
      message.payload.pinnedSubmission,
    );

    if (isTeacherSlideMode()) {
      renderTeacherPinnedSubmission(message);
    }
    return;
  }

  if (message.type === "quiz_reveal_state") {
    applyQuizRevealState(message.payload.activityId, message.payload.revealed);
    return;
  }

  if (message.type === "phase_change") {
    applyActivityPhase(message.payload.activityId, message.payload.phase);

    if (
      message.payload.activityType === "code" &&
      message.payload.phase !== "PAIR"
    ) {
      hidePeerSolutions(message.payload.activityId);
    }

    if (
      message.payload.activityType === "code" &&
      message.payload.phase !== "SHARE"
    ) {
      hidePinnedSubmission(message.payload.activityId);
    }

    return;
  }

  if (message.type === "timer_state") {
    applyActivityTimerState(message.payload.activityId, message.payload.timer);
    return;
  }

  if (message.type === "state_sync") {
    applyActivityStateFromSessionSnapshot(message.payload.activities);
  }
}

function applyActivityStateFromSessionSnapshot(
  activitiesSummaries: ActivityStateSummary[],
) {
  resetActivityUiBeforeStateSync();

  for (const activitySummary of activitiesSummaries) {
    applyActivityPhase(activitySummary.activityId, activitySummary.phase);
    applyActivityTimerState(activitySummary.activityId, activitySummary.timer);

    if (activitySummary.type === "quiz") {
      applyQuizRevealState(
        activitySummary.activityId,
        activitySummary.revealState.revealed,
      );
    }

    if (activitySummary.type === "code") {
      if (activitySummary.phase !== "PAIR") {
        hidePeerSolutions(activitySummary.activityId);
      }

      if (activitySummary.phase === "SHARE") {
        applyPinnedSubmissionState(
          activitySummary.activityId,
          activitySummary.pinnedSubmission,
        );
      } else {
        hidePinnedSubmission(activitySummary.activityId);
      }
    }
  }
}

function resetActivityUiBeforeStateSync() {
  for (const quizBinding of findQuizBindings()) {
    applyActivityPhase(quizBinding.activityId, "INACTIVE");
    hideActivityTimer(quizBinding.activityId);
    applyQuizRevealState(quizBinding.activityId, false);
  }

  for (const pollBinding of findPollBindings()) {
    applyActivityPhase(pollBinding.activityId, "INACTIVE");
    hideActivityTimer(pollBinding.activityId);
  }

  for (const codeBinding of findCodeEditorBindings()) {
    applyActivityPhase(codeBinding.activityId, "INACTIVE");
    hideActivityTimer(codeBinding.activityId);
    hidePeerSolutions(codeBinding.activityId);
    hidePinnedSubmission(codeBinding.activityId);
  }
}

function attachConnectionBadge() {
  if (document.getElementById("qi-student-connection-badge")) {
    return;
  }

  const badgeElement = document.createElement("div");
  badgeElement.id = "qi-student-connection-badge";
  badgeElement.className = "qi-connection-badge qi-connection-badge-pending";
  badgeElement.textContent = "Student runtime loading...";

  document.body.appendChild(badgeElement);
}

function updateConnectionBadge(
  message: string,
  variant: "pending" | "connected" | "error",
) {
  const badgeElement = document.getElementById("qi-student-connection-badge");
  if (!badgeElement) {
    console.warn("Connection badge element not found.");
    return;
  }

  badgeElement.textContent = message;
  badgeElement.className = `qi-connection-badge qi-connection-badge-${variant}`;
}

function tryParseServerMessage(
  rawMessage: string,
): StudentServerMessage | null {
  try {
    const parsed = JSON.parse(rawMessage);
    return parsed as StudentServerMessage;
  } catch (error) {
    console.error("Failed to parse server message:", error);
    return null;
  }
}

function getOrCreateStudentDisplayName(): string {
  const storageKey = "qi_student_display_name";
  const existingDisplayName = window.localStorage.getItem(storageKey);

  if (existingDisplayName && existingDisplayName.trim()) {
    return existingDisplayName.trim();
  }

  const promptedDisplayName = window.prompt(
    "Chosse a display name for Pair phase. This can be a pseudonym like LionKing or JustinBieber.",
    "",
  );

  const normalizedDisplayName = normalizeDisplayName(promptedDisplayName);
  window.localStorage.setItem(storageKey, normalizedDisplayName);
  return normalizedDisplayName;
}

function normalizeDisplayName(rawValue: string | null): string {
  const trimmedValue = rawValue?.trim() ?? "";

  if (!trimmedValue) {
    return createFallbackDisplayName();
  }

  const sanitizedValue = trimmedValue.replace(/\s+/g, " ").slice(0, 24);
  return sanitizedValue || createFallbackDisplayName();
}

function createFallbackDisplayName(): string {
  return `student-${Math.random().toString(36).slice(2, 6)}`;
}

function isTeacherSlideMode(): boolean {
  return getLessonRouteInfo().viewMode === "teacher_slide";
}

function applyLectureModeCssHooks(): void {
  document.documentElement.dataset.qiLectureMode = isTeacherSlideMode()
    ? "teacher-slide"
    : "student";
}
