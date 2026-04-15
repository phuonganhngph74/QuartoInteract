import {
  CodeResultMessage,
  CodeSubmissionAckMessage,
} from "../../src/shared/ws/code-editor.js";
import {
  ConnectAckMessage,
  ConnectErrorMessage,
  PollActivityStateSummary,
  QuizActivityStateSummary,
  StateSyncMessage,
} from "../../src/shared/ws/connect.js";
import {
  PeerIdentityModeStateMessage,
  PeerSolutionsMessage,
} from "../../src/shared/ws/peer.js";
import { PollSubmissionAckMessage } from "../../src/shared/ws/poll.js";
import type { PollAggregateMessage } from "../../src/shared/ws/poll.js";
import {
  QuizAggregateMessage,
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
import { highlightContextCodeBlocks } from "./code-editor/highlight-code.js";
import {
  findCodeEditorBindings,
  updateCodeEditorSubmitLabel,
  updateCodeEditorStatus,
} from "./code-editor/code-editor-dom.js";
import { CodeMirrorEditorAdapterFactory } from "./code-editor/codemirror-adapter.js";
import {
  hidePeerSolutions,
  renderPeerSolutions,
} from "./code-editor/peer-solutions-view.js";
import { registerPollControler } from "./poll/poll-controller.js";
import {
  findPollBindings,
  updatePollStatus,
  updatePollSubmitLabel,
} from "./poll/poll-dom.js";
import { registerQuizController } from "./quiz/quiz-controller.js";
import {
  findQuizBindings,
  updateQuizStatus,
  updateQuizSubmitLabel,
} from "./quiz/quiz-dom.js";
import { applyQuizRevealState } from "./quiz/quiz-reveal-view.js";
import { applyActivityPhase } from "./tps/phase-banner.js";
import { reapplyCachedTimerState } from "./tps/timer-display.js";
import {
  applyPinnedSubmissionState,
  hidePinnedSubmission,
} from "./code-editor/share-artifact-view.js";
import { validateRenderedActivityContract } from "./activity-contract-validation.js";
import { getLessonRouteInfo } from "./lesson-path.js";
import {
  renderTeacherPinnedSubmission,
  renderTeacherPinnedSubmissionSummary,
  renderTeacherSlidePollSummary,
  renderTeacherSlidePollAggregate,
  renderTeacherSlideQuizAggregate,
  renderTeacherSlideQuizSummary,
} from "./teacher-slide-runtime.js";
import { formatMessage } from "./i18n/format-message.js";
import messages from "./messages/lecture-runtime.json";
import {
  applyActivityStateFromSessionSnapshot,
  applyCodePhaseSideEffects,
  applyDefaultInactiveState,
} from "./lecture/activity-state.js";
import {
  attachConnectionBadge,
  updateConnectionBadge,
} from "./lecture/connection-badge.js";
import { removeTeacherCompanionSlidesInStudentMode } from "./lecture/teacher-companion-slides.js";
import { initializeTeacherSlideRuntime } from "./teacher-slide-runtime.js";

type StudentServerMessage =
  | ConnectAckMessage
  | ConnectErrorMessage
  | QuizSubmissionAckMessage
  | QuizAggregateMessage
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
  highlightContextCodeBlocks();

  if (isTeacherSlideMode()) {
    initializeTeacherSlideRuntime();
  } else {
    removeTeacherCompanionSlidesInStudentMode();
  }

  attachConnectionBadge(messages.badge.loading);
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

function connectStudentSocket() {
  if (
    studentSocket &&
    (studentSocket.readyState === WebSocket.OPEN ||
      studentSocket.readyState === WebSocket.CONNECTING)
  ) {
    updateConnectionBadge(messages.badge.alreadyConnected, "connected");
    return;
  }

  updateConnectionBadge(messages.badge.connecting, "pending");

  const webSocketProtocol =
    window.location.protocol === "https:" ? "wss" : "ws";
  const webSocketUrl = `${webSocketProtocol}://${window.location.host}/ws`;

  const socket = new WebSocket(webSocketUrl);
  studentSocket = socket;

  socket.addEventListener("open", () => {
    console.log(messages.log.connectionOpened);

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
    console.log(messages.log.messageReceived, event.data);

    const parsedMessage = tryParseServerMessage(event.data);
    if (!parsedMessage) {
      updateConnectionBadge(messages.badge.invalidServerMessage, "error");
      return;
    }

    handleStudentServerMessage(parsedMessage);
  });

  socket.addEventListener("close", () => {
    console.log(messages.log.connectionClosed);
    updateConnectionBadge(messages.badge.connectionClosed, "error");
    studentSocket = null;
  });

  socket.addEventListener("error", (event) => {
    console.error(messages.log.websocketError, event);
    updateConnectionBadge(messages.badge.websocketError, "error");
  });
}

function handleStudentServerMessage(message: StudentServerMessage) {
  if (message.type === "connect_ack") {
    updateConnectionBadge(
      formatMessage(messages.badge.connectedAs, {
        role: message.payload.role,
      }),
      "connected",
    );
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
        formatMessage(messages.submission.submittedAnswer, {
          answer: message.payload.answer,
        }),
      );
      updateQuizSubmitLabel(matchingQuizBinding, true);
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
        formatMessage(messages.submission.submittedAnswer, {
          answer: message.payload.answer,
        }),
      );
      updatePollSubmitLabel(matchingPollBinding, true);
    }
    return;
  }

  if (message.type === "quiz_aggregate") {
    if (isTeacherSlideMode()) {
      renderTeacherSlideQuizAggregate(message);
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
        messages.submission.codeSubmitted,
      );
      updateCodeEditorSubmitLabel(matchingCodeBinding, true);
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
    reapplyCachedTimerState(message.payload.activityId);

    if (message.payload.activityType === "code") {
      applyCodePhaseSideEffects(
        message.payload.activityId,
        message.payload.phase,
      );
    }

    return;
  }

  if (message.type === "timer_state") {
    applyActivityTimerState(message.payload.activityId, message.payload.timer);
    return;
  }

  if (message.type === "state_sync") {
    applyActivityStateFromSessionSnapshot(message.payload.activities);

    if (isTeacherSlideMode()) {
      renderTeacherSlideAggregateSummaries(
        message.payload.quizActivities,
        message.payload.pollActivities,
      );
      message.payload.activities.forEach(renderTeacherPinnedSubmissionSummary);
    }
  }
}

function renderTeacherSlideAggregateSummaries(
  quizActivities: QuizActivityStateSummary[],
  pollActivities: PollActivityStateSummary[],
): void {
  quizActivities.forEach(renderTeacherSlideQuizSummary);
  pollActivities.forEach(renderTeacherSlidePollSummary);
}

function tryParseServerMessage(
  rawMessage: string,
): StudentServerMessage | null {
  try {
    const parsed = JSON.parse(rawMessage);
    return parsed as StudentServerMessage;
  } catch (error) {
    console.error(messages.log.parseFailed, error);
    return null;
  }
}

function getOrCreateStudentDisplayName(): string {
  const storageKey = messages.displayName.storageKey;
  const existingDisplayName = window.localStorage.getItem(storageKey);

  if (existingDisplayName && existingDisplayName.trim()) {
    return existingDisplayName.trim();
  }

  const promptedDisplayName = window.prompt(
    messages.displayName.prompt,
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
  return `${messages.displayName.fallbackPrefix}${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

function isTeacherSlideMode(): boolean {
  return getLessonRouteInfo().viewMode === "teacher_slide";
}

function applyLectureModeCssHooks(): void {
  document.documentElement.dataset.qiLectureMode = isTeacherSlideMode()
    ? "teacher-slide"
    : "student";
}
