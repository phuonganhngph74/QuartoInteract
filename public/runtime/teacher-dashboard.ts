import {
  CodeActivityStateSummary,
  CodeSubmissionUpdateMessage,
} from "../../src/shared/ws/code-editor.js";
import {
  ActivityStateSummary,
  ConnectAckMessage,
  ConnectErrorMessage,
  PollActivityStateSummary,
  QuizActivityStateSummary,
  StateSyncMessage,
} from "../../src/shared/ws/connect.js";
import { PollAggregateMessage } from "../../src/shared/ws/poll.js";

import type {
  QuizAggregateMessage,
  QuizRevealStateMessage,
} from "../../src/shared/ws/quiz.js";
import type { PinnedSubmissionStateMessage } from "../../src/shared/ws/share.js";
import type { TimerStateMessage } from "../../src/shared/ws/timer.js";
import type { PhaseChangeMessage } from "../../src/shared/ws/tps.js";
import {
  attachCodeSubmissionFilterControls,
  renderCodeSubmissionSummaryList,
  renderLatestCodeSubmissionUpdate,
} from "./teacher/code-submission-view.js";
import {
  renderLatestPollAggregate,
  renderPollAggregateSummaryList,
} from "./teacher/poll-aggregate-view.js";
import {
  renderLatestQuizAggregate,
  renderQuizAggregatesSummaryList,
} from "./teacher/quiz-aggregate-view.js";
import {
  registerQuizRevealControls,
  renderQuizRevealState,
} from "./teacher/quiz-reveal-controls.js";
import {
  registerTpsPhaseControls,
  renderActivityPhaseSummaryList,
  renderLatestPhaseChange,
} from "./teacher/tps-phase-controls.js";
import {
  registerTpsTimerControls,
  renderActivityTimerSummaryList,
  renderLatestTimerState,
} from "./teacher/tps-timer-controls.js";
import {
  registerShareControls,
  renderPinnedSubmissionState,
  renderPinnedSubmissionSummaryList,
} from "./teacher/share-controls.js";
import type { PeerIdentityModeStateMessage } from "../../src/shared/ws/peer.js";
import {
  registerPeerIdentityControls,
  renderPeerIdentityModeFromStateSync,
  renderPeerIdentityModeState,
} from "./teacher/peer-identity-controls.js";
import {
  createActivityNavigationController,
  replaceGlobalManifestMetadata,
} from "./teacher/activity-navigation.js";
import { loadTeacherLessonManifest } from "./teacher/lesson-manifest-client.js";
import type { SessionPresenceStateMessage } from "../../src/shared/ws/presence.js";
import { renderDashboardMetrics } from "./teacher/dashboard-metrics.js";
import { renderSelectedActivityPanels } from "./teacher/activity-panels.js";
import { createContextualControlsController } from "./teacher/contextual-controls.js";
import { createCodeReviewWorkspaceController } from "./teacher/code-review-workspace.js";
import { getLessonRouteInfo } from "./lesson-path.js";

type TeacherServerMessage =
  | ConnectAckMessage
  | ConnectErrorMessage
  | StateSyncMessage
  | QuizAggregateMessage
  | QuizRevealStateMessage
  | PollAggregateMessage
  | CodeSubmissionUpdateMessage
  | PeerIdentityModeStateMessage
  | SessionPresenceStateMessage
  | PinnedSubmissionStateMessage
  | TimerStateMessage
  | PhaseChangeMessage;

const teacherLoginForm = document.querySelector<HTMLFormElement>(
  "#teacher-login-form",
);
const teacherPasswordInput =
  document.querySelector<HTMLInputElement>("#teacher-password");
const teacherConnectButton = document.querySelector<HTMLButtonElement>(
  "#teacher-connect-button",
);
const connectionStatusElement =
  document.querySelector<HTMLElement>("#connection-status");
const connectionLogElement =
  document.querySelector<HTMLElement>("#connection-log");

const dashboardLiveBadgeElement = document.querySelector<HTMLElement>(
  "#dashboard-live-badge",
);
const dashboardActivityNavElement = document.querySelector<HTMLElement>(
  "#dashboard-activity-nav",
);
const dashboardActivitySelectElement =
  document.querySelector<HTMLSelectElement>("#dashboard-activity-select");
const dashboardLessonTitleElement =
  document.querySelector<HTMLElement>("#dashboard-lesson-title");
const dashboardLessonMetaElement =
  document.querySelector<HTMLElement>("#dashboard-lesson-meta");
const dashboardSelectedActivityTitleElement =
  document.querySelector<HTMLElement>("#dashboard-selected-activity-title");
const dashboardSelectedActivityMetaElement =
  document.querySelector<HTMLElement>("#dashboard-selected-activity-meta");
const dashboardPhaseBadgeElement = document.querySelector<HTMLElement>(
  "#dashboard-phase-badge",
);
const dashboardTimerBadgeElement = document.querySelector<HTMLElement>(
  "#dashboard-timer-badge",
);

const dashboardMetricsGridElement = document.querySelector<HTMLElement>(
  "#dashboard-metrics-grid",
);
const dashboardActivityChartTitleElement = document.querySelector<HTMLElement>(
  "#dashboard-activity-chart-title",
);
const dashboardActivityChartSubtitleElement =
  document.querySelector<HTMLElement>("#dashboard-activity-chart-subtitle");
const dashboardActivityChartElement = document.querySelector<HTMLElement>(
  "#dashboard-activity-chart",
);
const dashboardRecentSubmissionsElement = document.querySelector<HTMLElement>(
  "#dashboard-recent-submissions",
);
const dashboardCodeFilterSectionElement = document.querySelector<HTMLElement>(
  "#dashboard-code-filter-section",
);
const dashboardPeerIdentitySectionElement = document.querySelector<HTMLElement>(
  "#dashboard-peer-identity-controls-section",
);
const dashboardTimerSectionElement = document.querySelector<HTMLElement>(
  "#dashboard-timer-section",
);
const dashboardRevealSectionElement = document.querySelector<HTMLElement>(
  "#dashboard-reveal-section",
);
const dashboardCodeReviewSectionElement = document.querySelector<HTMLElement>(
  "#dashboard-code-review-section",
);
const dashboardDetailedCodeSectionElement = document.querySelector<HTMLElement>(
  "#dashboard-detailed-code-section",
);
const dashboardSubmissionRailElement = document.querySelector<HTMLElement>(
  "#dashboard-submission-rail",
);
const dashboardReviewPreviewTitleElement = document.querySelector<HTMLElement>(
  "#dashboard-review-preview-title",
);
const dashboardReviewPreviewMetaElement = document.querySelector<HTMLElement>(
  "#dashboard-review-preview-meta",
);
const dashboardReviewPreviewStatusElement = document.querySelector<HTMLElement>(
  "#dashboard-review-preview-status",
);
const dashboardReviewPreviewTestsElement = document.querySelector<HTMLElement>(
  "#dashboard-review-preview-tests",
);
const dashboardReviewPreviewCodeElement = document.querySelector<HTMLElement>(
  "#dashboard-review-preview-code",
);
const dashboardReviewPinButtonElement =
  document.querySelector<HTMLButtonElement>("#dashboard-review-pin-button");
const dashboardReviewClearPinButtonElement =
  document.querySelector<HTMLButtonElement>(
    "#dashboard-review-clear-pin-button",
  );
const dashboardCodeReviewStatusElement = document.querySelector<HTMLElement>(
  "#dashboard-code-review-status",
);

const quizAggregateOutputElement = document.querySelector<HTMLElement>(
  "#quiz-aggregate-output",
);
const quizRevealActivityIdInputElement =
  document.querySelector<HTMLInputElement>("#quiz-reveal-activity-id");
const quizRevealButtonElement = document.querySelector<HTMLButtonElement>(
  "#quiz-reveal-button",
);
const quizHideButtonElement =
  document.querySelector<HTMLButtonElement>("#quiz-hide-button");
const quizRevealStateOutputElement = document.querySelector<HTMLElement>(
  "#quiz-reveal-state-output",
);

const pollAggregateOutputElement = document.querySelector<HTMLElement>(
  "#poll-aggregate-output",
);

const codeSubmissionOutputElement = document.querySelector<HTMLElement>(
  "#code-submission-output",
);

const tpsActivityIdInputElement =
  document.querySelector<HTMLInputElement>("#tps-activity-id");
const tpsActivityTypeSelectElement =
  document.querySelector<HTMLSelectElement>("#tps-activity-type");
const tpsThinkButtonElement =
  document.querySelector<HTMLButtonElement>("#tps-think-button");
const tpsPairButtonElement =
  document.querySelector<HTMLButtonElement>("#tps-pair-button");
const tpsShareButtonElement =
  document.querySelector<HTMLButtonElement>("#tps-share-button");
const tpsDoneButtonElement =
  document.querySelector<HTMLButtonElement>("#tps-done-button");
const tpsPhaseOutputElement =
  document.querySelector<HTMLElement>("#tps-phase-output");

const peerIdentityModeSelectElement = document.querySelector<HTMLSelectElement>(
  "#peer-identity-mode",
);
const peerIdentityUpdateButtonElement =
  document.querySelector<HTMLButtonElement>("#peer-identity-update-button");
const peerIdentityOutputElement = document.querySelector<HTMLElement>(
  "#peer-identity-output",
);

const timerActivityIdInputElement =
  document.querySelector<HTMLInputElement>("#timer-activity-id");
const timerActivityTypeSelectElement =
  document.querySelector<HTMLSelectElement>("#timer-activity-type");
const timerDurationInputElement = document.querySelector<HTMLInputElement>(
  "#timer-duration-seconds",
);
const timerStartButtonElement = document.querySelector<HTMLButtonElement>(
  "#timer-start-button",
);
const timerStopButtonElement =
  document.querySelector<HTMLButtonElement>("#timer-stop-button");
const timerClearButtonElement = document.querySelector<HTMLButtonElement>(
  "#timer-clear-button",
);
const timerOutputElement = document.querySelector<HTMLElement>("#timer-output");

const shareActivityIdInputElement =
  document.querySelector<HTMLInputElement>("#share-activity-id");
const shareSubmitterIdInputElement = document.querySelector<HTMLInputElement>(
  "#share-submitter-id",
);
const sharePinButtonElement =
  document.querySelector<HTMLButtonElement>("#share-pin-button");
const shareClearButtonElement = document.querySelector<HTMLButtonElement>(
  "#share-clear-button",
);
const shareOutputElement = document.querySelector<HTMLElement>("#share-output");

const codeFilterActivityIdInputElement =
  document.querySelector<HTMLInputElement>("#code-filter-activity-id");

if (
  !teacherLoginForm ||
  !teacherPasswordInput ||
  !teacherConnectButton ||
  !connectionStatusElement ||
  !connectionLogElement ||
  !dashboardLiveBadgeElement ||
  !dashboardActivityNavElement ||
  !dashboardActivitySelectElement ||
  !dashboardLessonTitleElement ||
  !dashboardLessonMetaElement ||
  !dashboardSelectedActivityTitleElement ||
  !dashboardSelectedActivityMetaElement ||
  !dashboardPhaseBadgeElement ||
  !dashboardTimerBadgeElement ||
  !dashboardMetricsGridElement ||
  !dashboardActivityChartTitleElement ||
  !dashboardActivityChartSubtitleElement ||
  !dashboardActivityChartElement ||
  !dashboardRecentSubmissionsElement ||
  !dashboardCodeFilterSectionElement ||
  !dashboardPeerIdentitySectionElement ||
  !dashboardTimerSectionElement ||
  !dashboardRevealSectionElement ||
  !dashboardCodeReviewSectionElement ||
  !dashboardDetailedCodeSectionElement ||
  !dashboardSubmissionRailElement ||
  !dashboardReviewPreviewTitleElement ||
  !dashboardReviewPreviewMetaElement ||
  !dashboardReviewPreviewStatusElement ||
  !dashboardReviewPreviewTestsElement ||
  !dashboardReviewPreviewCodeElement ||
  !dashboardReviewPinButtonElement ||
  !dashboardReviewClearPinButtonElement ||
  !dashboardCodeReviewStatusElement ||
  !quizAggregateOutputElement ||
  !quizRevealActivityIdInputElement ||
  !quizRevealButtonElement ||
  !quizHideButtonElement ||
  !quizRevealStateOutputElement ||
  !pollAggregateOutputElement ||
  !codeSubmissionOutputElement ||
  !tpsActivityIdInputElement ||
  !tpsActivityTypeSelectElement ||
  !tpsThinkButtonElement ||
  !tpsPairButtonElement ||
  !tpsShareButtonElement ||
  !tpsDoneButtonElement ||
  !tpsPhaseOutputElement ||
  !peerIdentityModeSelectElement ||
  !peerIdentityUpdateButtonElement ||
  !peerIdentityOutputElement ||
  !timerActivityIdInputElement ||
  !timerActivityTypeSelectElement ||
  !timerDurationInputElement ||
  !timerStartButtonElement ||
  !timerStopButtonElement ||
  !timerClearButtonElement ||
  !timerOutputElement ||
  !shareActivityIdInputElement ||
  !shareSubmitterIdInputElement ||
  !sharePinButtonElement ||
  !shareClearButtonElement ||
  !shareOutputElement ||
  !codeFilterActivityIdInputElement
) {
  throw new Error("Teacher dashboard DOM elements are missing");
}

const teacherLoginFormElement = teacherLoginForm;
const teacherPasswordInputElement = teacherPasswordInput;
const teacherConnectButtonElement = teacherConnectButton;
const connectionStatusElementNode = connectionStatusElement;
const connectionLogElementNode = connectionLogElement;
const dashboardLiveBadgeElementNode = dashboardLiveBadgeElement;
const dashboardLessonTitleElementNode = dashboardLessonTitleElement;
const dashboardLessonMetaElementNode = dashboardLessonMetaElement;
const dashboardMetricsGridElementNode = dashboardMetricsGridElement;
const dashboardActivityChartTitleElementNode =
  dashboardActivityChartTitleElement;
const dashboardActivityChartSubtitleElementNode =
  dashboardActivityChartSubtitleElement;
const dashboardActivityChartElementNode = dashboardActivityChartElement;
const dashboardRecentSubmissionsElementNode = dashboardRecentSubmissionsElement;
const dashboardCodeFilterSectionElementNode = dashboardCodeFilterSectionElement;
const dashboardPeerIdentitySectionElementNode =
  dashboardPeerIdentitySectionElement;
const dashboardTimerSectionElementNode = dashboardTimerSectionElement;
const dashboardRevealSectionElementNode = dashboardRevealSectionElement;
const dashboardCodeReviewSectionElementNode = dashboardCodeReviewSectionElement;
const dashboardDetailedCodeSectionElementNode =
  dashboardDetailedCodeSectionElement;
const dashboardSubmissionRailElementNode = dashboardSubmissionRailElement;
const dashboardReviewPreviewTitleElementNode =
  dashboardReviewPreviewTitleElement;
const dashboardReviewPreviewMetaElementNode =
  dashboardReviewPreviewMetaElement;
const dashboardReviewPreviewStatusElementNode =
  dashboardReviewPreviewStatusElement;
const dashboardReviewPreviewTestsElementNode =
  dashboardReviewPreviewTestsElement;
const dashboardReviewPreviewCodeElementNode =
  dashboardReviewPreviewCodeElement;
const dashboardReviewPinButtonElementNode =
  dashboardReviewPinButtonElement;
const dashboardReviewClearPinButtonElementNode =
  dashboardReviewClearPinButtonElement;
const dashboardCodeReviewStatusElementNode =
  dashboardCodeReviewStatusElement;
const quizAggregateOutputElementNode = quizAggregateOutputElement;
const quizRevealActivityIdInputElementNode = quizRevealActivityIdInputElement;
const quizRevealButtonElementNode = quizRevealButtonElement;
const quizHideButtonElementNode = quizHideButtonElement;
const quizRevealStateOutputElementNode = quizRevealStateOutputElement;
const pollAggregateOutputElementNode = pollAggregateOutputElement;
const codeSubmissionOutputElementNode = codeSubmissionOutputElement;
const tpsActivityIdInputElementNode = tpsActivityIdInputElement;
const tpsActivityTypeSelectElementNode = tpsActivityTypeSelectElement;
const tpsThinkButtonElementNode = tpsThinkButtonElement;
const tpsPairButtonElementNode = tpsPairButtonElement;
const tpsShareButtonElementNode = tpsShareButtonElement;
const tpsDoneButtonElementNode = tpsDoneButtonElement;
const tpsPhaseOutputElementNode = tpsPhaseOutputElement;
const peerIdentityModeSelectElementNode = peerIdentityModeSelectElement;
const peerIdentityUpdateButtonElementNode = peerIdentityUpdateButtonElement;
const peerIdentityOutputElementNode = peerIdentityOutputElement;
const timerActivityIdInputElementNode = timerActivityIdInputElement;
const timerActivityTypeSelectElementNode = timerActivityTypeSelectElement;
const timerDurationInputElementNode = timerDurationInputElement;
const timerStartButtonElementNode = timerStartButtonElement;
const timerStopButtonElementNode = timerStopButtonElement;
const timerClearButtonElementNode = timerClearButtonElement;
const timerOutputElementNode = timerOutputElement;
const shareActivityIdInputElementNode = shareActivityIdInputElement;
const shareSubmittedIdInputElementNode = shareSubmitterIdInputElement;
const sharePinButtonElementNode = sharePinButtonElement;
const shareClearButtonElementNode = shareClearButtonElement;
const shareOutputElementNode = shareOutputElement;
const codeFilterActivityIdInputElementNode = codeFilterActivityIdInputElement;

let teacherSocket: WebSocket | null = null;
let latestActivitySummaries: ActivityStateSummary[] = [];
let latestQuizActivitySummaries: QuizActivityStateSummary[] = [];
let latestPollActivitySummaries: PollActivityStateSummary[] = [];
let latestCodeActivitySummaries: CodeActivityStateSummary[] = [];
let latestSessionPresence: SessionPresenceStateMessage["payload"] | null = null;

const activityNavigationController = createActivityNavigationController({
  navigationContainerElement: dashboardActivityNavElement,
  navigationSelectElement: dashboardActivitySelectElement,
  selectedTitleElement: dashboardSelectedActivityTitleElement,
  selectedMetaElement: dashboardSelectedActivityMetaElement,
  selectedPhaseBadgeElement: dashboardPhaseBadgeElement,
  selectedTimerBadgeElement: dashboardTimerBadgeElement,
  utilityInputElements: {
    quizRevealActivityIdInputElement: quizRevealActivityIdInputElementNode,
    tpsActivityIdInputElement: tpsActivityIdInputElementNode,
    tpsActivityTypeSelectElement: tpsActivityTypeSelectElementNode,
    timerActivityIdInputElement: timerActivityIdInputElementNode,
    timerActivityTypeSelectElement: timerActivityTypeSelectElementNode,
    shareActivityIdInputElement: shareActivityIdInputElementNode,
    codeFilterActivityIdInputElement: codeFilterActivityIdInputElementNode,
  },
});

const contextualControlsController = createContextualControlsController({
  codeFilterSectionElement: dashboardCodeFilterSectionElementNode,
  peerIdentitySectionElement: dashboardPeerIdentitySectionElementNode,
  timerSectionElement: dashboardTimerSectionElementNode,
  revealSectionElement: dashboardRevealSectionElementNode,
  codeReviewSectionElement: dashboardCodeReviewSectionElementNode,
  detailedCodeSectionElement: dashboardDetailedCodeSectionElementNode,
  phaseButtonElements: {
    think: tpsThinkButtonElementNode,
    pair: tpsPairButtonElementNode,
    share: tpsShareButtonElementNode,
    done: tpsDoneButtonElementNode,
  },
});

const codeReviewWorkspaceController = createCodeReviewWorkspaceController({
  getSocket: () => teacherSocket,
  sectionElement: dashboardCodeReviewSectionElementNode,
  submissionRailElement: dashboardSubmissionRailElementNode,
  previewTitleElement: dashboardReviewPreviewTitleElementNode,
  previewMetaElement: dashboardReviewPreviewMetaElementNode,
  previewStatusElement: dashboardReviewPreviewStatusElementNode,
  previewTestsElement: dashboardReviewPreviewTestsElementNode,
  previewCodeElement: dashboardReviewPreviewCodeElementNode,
  pinButtonElement: dashboardReviewPinButtonElementNode,
  clearPinButtonElement: dashboardReviewClearPinButtonElementNode,
  workspaceStatusElement: dashboardCodeReviewStatusElementNode,
});

void initializeTeacherLessonContext();
activityNavigationController.subscribe(() => {
  renderDashboardOverview();
});

registerQuizRevealControls({
  getSocket: () => teacherSocket,
  activityIdInputElement: quizRevealActivityIdInputElementNode,
  revealButtonElement: quizRevealButtonElementNode,
  hideButtonElement: quizHideButtonElementNode,
  revealStateOutputElement: quizRevealStateOutputElementNode,
});

registerTpsPhaseControls({
  getSocket: () => teacherSocket,
  activityIdInputElement: tpsActivityIdInputElementNode,
  activityTypeSelectElement: tpsActivityTypeSelectElementNode,
  thinkButtonElement: tpsThinkButtonElementNode,
  pairButtonElement: tpsPairButtonElementNode,
  shareButtonElement: tpsShareButtonElementNode,
  doneButtonElement: tpsDoneButtonElementNode,
  outputElement: tpsPhaseOutputElementNode,
});

registerPeerIdentityControls({
  getSocket: () => teacherSocket,
  modeSelectElement: peerIdentityModeSelectElementNode,
  updateButtonElement: peerIdentityUpdateButtonElementNode,
  outputElement: peerIdentityOutputElementNode,
});

registerTpsTimerControls({
  getSocket: () => teacherSocket,
  activityIdInputElement: timerActivityIdInputElementNode,
  activityTypeSelectElement: timerActivityTypeSelectElementNode,
  durationInputElement: timerDurationInputElementNode,
  startButtonElement: timerStartButtonElementNode,
  stopButtonElement: timerStopButtonElementNode,
  clearButtonElement: timerClearButtonElementNode,
  outputElement: timerOutputElementNode,
});

registerShareControls({
  getSocket: () => teacherSocket,
  activityIdInputElement: shareActivityIdInputElementNode,
  submittedIdInputElement: shareSubmittedIdInputElementNode,
  pinButtonElement: sharePinButtonElementNode,
  clearButtonElement: shareClearButtonElementNode,
  outputElement: shareOutputElementNode,
});

attachCodeSubmissionFilterControls(codeSubmissionOutputElementNode);

teacherLoginFormElement.addEventListener("submit", (event: SubmitEvent) => {
  event.preventDefault();

  const teacherPassword = teacherPasswordInputElement.value.trim();
  if (!teacherPassword) {
    updateStatus("Please enter the teacher password.", "error");
    return;
  }

  if (
    teacherSocket &&
    (teacherSocket.readyState === WebSocket.OPEN ||
      teacherSocket.readyState === WebSocket.CONNECTING)
  ) {
    updateStatus("Already connected to WebSocket server.", "error");
    appendLogLine("Teacher WebSocket is already connected.");
    return;
  }

  teacherConnectButtonElement.disabled = true;
  updateStatus("Connecting to WebSocket server...", "default");
  updateLiveBadge("Connecting", false);
  appendLogLine("Opening teacher WebSocket connection...");

  const webSocketProtocol =
    window.location.protocol === "https:" ? "wss" : "ws";
  const webSocketUrl = `${webSocketProtocol}://${window.location.host}/ws`;

  const socket = new WebSocket(webSocketUrl);
  teacherSocket = socket;

  socket.addEventListener("open", () => {
    appendLogLine(
      "WebSocket connection opened. Sending authentication message...",
    );

    const lessonRouteInfo = getLessonRouteInfo();

    socket.send(
      JSON.stringify({
        type: "connect",
        payload: {
          role: "teacher",
          lessonId: lessonRouteInfo.lessonId,
          password: teacherPassword,
        },
      }),
    );
  });

  socket.addEventListener("message", (event: MessageEvent<string>) => {
    appendLogLine(`Received message: ${event.data}`);

    const parsed = tryParseServerMessage(event.data);
    if (!parsed) {
      updateStatus("Received invalid message from server.", "error");
      updateLiveBadge("Error", false);
      appendLogLine("Failed to parse server message.");
      teacherConnectButtonElement.disabled = false;
      return;
    }

    handleTeacherServerMessage(parsed);
  });

  socket.addEventListener("close", () => {
    appendLogLine("WebSocket connection closed.");
    updateLiveBadge("Offline", false);
    teacherConnectButtonElement.disabled = false;
    teacherSocket = null;
  });

  socket.addEventListener("error", () => {
    updateStatus("WebSocket connection error occurred.", "error");
    updateLiveBadge("Error", false);
    appendLogLine("WebSocket connection error.");
    teacherConnectButtonElement.disabled = false;
  });
});

function updateStatus(
  message: string,
  variant: "default" | "connected" | "error",
) {
  connectionStatusElementNode.textContent = message;
  connectionStatusElementNode.className =
    variant === "default" ? "status" : `status ${variant}`;
}

function updateLiveBadge(label: string, connected: boolean): void {
  dashboardLiveBadgeElementNode.textContent = label;
  dashboardLiveBadgeElementNode.className = connected
    ? "dashboard-chip dashboard-chip-live"
    : "dashboard-chip dashboard-chip-live-offline";
}

function handleTeacherServerMessage(message: TeacherServerMessage) {
  if (message.type === "connect_ack") {
    updateStatus(
      `Connected as ${message.payload.role}. Connection ID: ${message.payload.connectionId}`,
      "connected",
    );
    updateLiveBadge("Live", true);
    teacherConnectButtonElement.disabled = false;
    return;
  }

  if (message.type === "connect_error") {
    updateStatus(message.payload.message, "error");
    updateLiveBadge("Error", false);
    teacherConnectButtonElement.disabled = false;
    return;
  }

  if (message.type === "state_sync") {
    appendLogLine(
      `State sync received. Server time: ${new Date(message.payload.serverTime).toISOString()}`,
    );

    latestActivitySummaries = message.payload.activities;
    latestQuizActivitySummaries = message.payload.quizActivities;
    latestPollActivitySummaries = message.payload.pollActivities;
    latestCodeActivitySummaries = message.payload.codeActivities;
    latestSessionPresence = message.payload.sessionPresence;

    activityNavigationController.applyActivityStateSummaries(
      message.payload.activities,
    );

    renderQuizAggregatesSummaryList(
      quizAggregateOutputElementNode,
      message.payload.quizActivities ?? [],
    );

    renderPollAggregateSummaryList(
      pollAggregateOutputElementNode,
      message.payload.pollActivities ?? [],
    );

    renderCodeSubmissionSummaryList(
      codeSubmissionOutputElementNode,
      message.payload.codeActivities,
    );

    renderActivityPhaseSummaryList(
      tpsPhaseOutputElementNode,
      message.payload.activities,
    );

    renderActivityTimerSummaryList(
      timerOutputElementNode,
      message.payload.activities,
    );

    renderPeerIdentityModeFromStateSync(
      peerIdentityOutputElementNode,
      message.payload.peerIdentityMode,
    );

    peerIdentityModeSelectElementNode.value = message.payload.peerIdentityMode;
    renderActivityTimerSummaryList(
      timerOutputElementNode,
      message.payload.activities,
    );

    renderPinnedSubmissionSummaryList(
      shareOutputElementNode,
      message.payload.activities,
    );

    renderDashboardOverview();
    return;
  }

  if (message.type === "quiz_aggregate") {
    upsertQuizAggregate(message);
    renderDashboardOverview();
    return;
  }

  if (message.type === "poll_aggregate") {
    upsertPollAggregate(message);
    renderDashboardOverview();
    return;
  }

  if (message.type === "code_submission_update") {
    upsertCodeActivitySummary(message.payload);
    renderLatestCodeSubmissionUpdate(codeSubmissionOutputElementNode, message);
    renderDashboardOverview();
    return;
  }

  if (message.type === "phase_change") {
    renderLatestPhaseChange(tpsPhaseOutputElementNode, message);
    upsertActivityPhase(message.payload.activityId, message.payload.phase);
    activityNavigationController.applyPhaseChange(
      message.payload.activityId,
      message.payload.phase,
    );
    return;
  }

  if (message.type === "timer_state") {
    renderLatestTimerState(timerOutputElementNode, message);
    upsertActivityTimer(message.payload.activityId, message.payload.timer);
    activityNavigationController.applyTimerState(
      message.payload.activityId,
      message.payload.timer,
    );
    return;
  }

  if (message.type === "pinned_submission_state") {
    upsertPinnedSubmissionState(message.payload.activityId, message.payload.pinnedSubmission, message.payload.updatedAt);
    renderDashboardOverview();
    return;
  }

  if (message.type === "peer_identity_mode_state") {
    renderPeerIdentityModeState(peerIdentityOutputElementNode, message);
    peerIdentityModeSelectElementNode.value = message.payload.mode;
    return;
  }

  if (message.type === "session_presence_state") {
    latestSessionPresence = message.payload;
    renderDashboardOverview();
    return;
  }

  if (message.type === "quiz_reveal_state") {
    renderQuizRevealState(quizRevealStateOutputElementNode, message);
  }
}

function renderDashboardOverview() {
  const selectedActivity = activityNavigationController.getSelectedActivity();

  contextualControlsController.applySelectedActivity(selectedActivity);

  renderDashboardMetrics(dashboardMetricsGridElementNode, {
    selectedActivity,
    activities: latestActivitySummaries,
    quizActivities: latestQuizActivitySummaries,
    pollActivities: latestPollActivitySummaries,
    codeActivities: latestCodeActivitySummaries,
    sessionPresence: latestSessionPresence,
  });

  renderSelectedActivityPanels(
    dashboardActivityChartTitleElementNode,
    dashboardActivityChartSubtitleElementNode,
    dashboardActivityChartElementNode,
    dashboardRecentSubmissionsElementNode,
    {
      selectedActivity,
      quizActivities: latestQuizActivitySummaries,
      pollActivities: latestPollActivitySummaries,
      codeActivities: latestCodeActivitySummaries,
    },
  );

  codeReviewWorkspaceController.render({
    selectedActivity,
    activitySummaries: latestActivitySummaries,
    codeActivities: latestCodeActivitySummaries,
  });
}

async function initializeTeacherLessonContext(): Promise<void> {
  const lessonRouteInfo = getLessonRouteInfo();

  dashboardLessonTitleElementNode.textContent =
    `Teacher Dashboard — ${lessonRouteInfo.lessonId}`;
  dashboardLessonMetaElementNode.textContent =
    `Lesson route: /lessons/${lessonRouteInfo.lessonId}/teacher`;

  const lessonManifest = await loadTeacherLessonManifest();

  if (!lessonManifest) {
    dashboardLessonMetaElementNode.textContent =
      `Lesson route: /lessons/${lessonRouteInfo.lessonId}/teacher · Manifest could not be loaded.`;
    replaceGlobalManifestMetadata([]);
    activityNavigationController.setManifestMetadata([]);
    activityNavigationController.bootstrapActivitiesFromManifest();
    renderDashboardOverview();
    return;
  }

  dashboardLessonTitleElementNode.textContent =
    `Teacher Dashboard — ${lessonManifest.lessonId}`;
  dashboardLessonMetaElementNode.textContent =
    `${lessonManifest.activities.length} activit${
      lessonManifest.activities.length === 1 ? "y" : "ies"
    } loaded from the lesson manifest.`;

  const manifestMetadata = lessonManifest.activities.map((activity, index) => ({
    activityId: activity.activityId,
    activityType: activity.activityType,
    title: activity.title,
    subtitle: activity.slideLabel,
    order: (index + 1) * 10,
  }));

  replaceGlobalManifestMetadata(manifestMetadata);
  activityNavigationController.setManifestMetadata(manifestMetadata);
  activityNavigationController.bootstrapActivitiesFromManifest();
  renderDashboardOverview();
}

function upsertQuizAggregate(message: QuizAggregateMessage) {
  const nextSummary: QuizActivityStateSummary = {
    activityId: message.payload.activityId,
    totalSubmissions: message.payload.totalSubmissions,
    distribution: message.payload.distribution,
    updatedAt: message.payload.updatedAt,
  };

  latestQuizActivitySummaries = upsertSummaryByActivityId(
    latestQuizActivitySummaries,
    nextSummary,
  );
}

function upsertCodeActivitySummary(nextSummary: CodeActivityStateSummary) {
  latestCodeActivitySummaries = upsertSummaryByActivityId(
    latestCodeActivitySummaries,
    nextSummary,
  );
}

function upsertActivityPhase(
  activityId: string,
  phase: ActivityStateSummary["phase"],
) {
  latestActivitySummaries = latestActivitySummaries.map((activitySummary) =>
    activitySummary.activityId === activityId
      ? {
          ...activitySummary,
          phase,
          phaseUpdatedAt: Date.now(),
        }
      : activitySummary,
  );
}

function upsertActivityTimer(
  activityId: string,
  timer: ActivityStateSummary["timer"],
) {
  latestActivitySummaries = latestActivitySummaries.map((activitySummary) =>
    activitySummary.activityId === activityId
      ? {
          ...activitySummary,
          timer,
        }
      : activitySummary,
  );
}

function upsertSummaryByActivityId<T extends { activityId: string }>(
  summaries: T[],
  nextSummary: T,
): T[] {
  const existingIndex = summaries.findIndex(
    (summary) => summary.activityId === nextSummary.activityId,
  );

  if (existingIndex < 0) {
    return [...summaries, nextSummary];
  }

  const nextSummaries = [...summaries];
  nextSummaries[existingIndex] = nextSummary;
  return nextSummaries;
}

function upsertPollAggregate(message: PollAggregateMessage) {
  const nextSummary: PollActivityStateSummary = {
    activityId: message.payload.activityId,
    totalSubmissions: message.payload.totalSubmissions,
    distribution: message.payload.distribution,
    updatedAt: message.payload.updatedAt,
  };

  latestPollActivitySummaries = upsertSummaryByActivityId(
    latestPollActivitySummaries,
    nextSummary,
  );
}

function upsertPinnedSubmissionState(
  activityId: string,
  pinnedSubmission: ActivityStateSummary["pinnedSubmission"],
  updatedAt: number,
): void {
  latestActivitySummaries = latestActivitySummaries.map((activitySummary) =>
    activitySummary.activityId === activityId
      ? {
          ...activitySummary,
          pinnedSubmission,
          pinnedSubmissionUpdatedAt: updatedAt,
        }
      : activitySummary,
  );
}

function appendLogLine(message: string) {
  const timestamp = new Date().toLocaleTimeString();
  const nextLine = `[${timestamp}] ${message}`;
  connectionLogElementNode.textContent =
    connectionLogElementNode.textContent === "Waiting for WebSocket activity..."
      ? nextLine
      : `${connectionLogElementNode.textContent}\n${nextLine}`;
}

function tryParseServerMessage(
  rawMessage: string,
): TeacherServerMessage | null {
  try {
    return JSON.parse(rawMessage) as TeacherServerMessage;
  } catch {
    return null;
  }
}
