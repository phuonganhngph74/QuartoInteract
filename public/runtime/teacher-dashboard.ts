import type {
  CodeActivityStateSummary,
  CodeSubmissionUpdateMessage,
} from "../../src/shared/ws/code-editor.js";
import type {
  ActivityStateSummary,
  ConnectAckMessage,
  ConnectErrorMessage,
  PollActivityStateSummary,
  QuizActivityStateSummary,
  StateSyncMessage,
} from "../../src/shared/ws/connect.js";
import type { PeerIdentityModeStateMessage } from "../../src/shared/ws/peer.js";
import type { PollAggregateMessage } from "../../src/shared/ws/poll.js";
import type {
  QuizAggregateMessage,
  QuizRevealStateMessage,
} from "../../src/shared/ws/quiz.js";
import type { PinnedSubmissionStateMessage } from "../../src/shared/ws/share.js";
import type { SessionPresenceStateMessage } from "../../src/shared/ws/presence.js";
import type { TimerStateMessage } from "../../src/shared/ws/timer.js";
import type { PhaseChangeMessage } from "../../src/shared/ws/tps.js";
import { formatMessage } from "./i18n/format-message.js";
import { getLessonRouteInfo } from "./lesson-path.js";
import messages from "./messages/teacher-dashboard.json";
import { renderSelectedActivityPanels } from "./teacher/activity-panels.js";
import {
  createActivityNavigationController,
  replaceGlobalManifestMetadata,
} from "./teacher/activity-navigation.js";
import { createCodeReviewWorkspaceController } from "./teacher/code-review-workspace.js";
import { createContextualControlsController } from "./teacher/contextual-controls.js";
import { renderDashboardMetrics } from "./teacher/dashboard-metrics.js";
import { loadTeacherLessonManifest } from "./teacher/lesson-manifest-client.js";
import {
  registerPeerIdentityControls,
  renderPeerIdentityModeFromStateSync,
  renderPeerIdentityModeState,
} from "./teacher/peer-identity-controls.js";
import {
  renderPollAggregateSummaryList,
} from "./teacher/poll-aggregate-view.js";
import {
  registerQuizRevealControls,
  renderQuizRevealState,
} from "./teacher/quiz-reveal-controls.js";
import {
  renderQuizAggregatesSummaryList,
} from "./teacher/quiz-aggregate-view.js";
import {
  registerShareControls,
  renderPinnedSubmissionSummaryList,
} from "./teacher/share-controls.js";
import { registerResetControls } from "./teacher/reset-controls.js";
import { getTeacherDashboardDom } from "./teacher/teacher-dashboard-dom.js";
import {
  upsertActivityPhase,
  upsertActivityTimer,
  upsertPinnedSubmissionState,
  upsertSummaryByActivityId,
} from "./teacher/teacher-dashboard-state.js";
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

const dom = getTeacherDashboardDom();

let teacherSocket: WebSocket | null = null;
let latestActivitySummaries: ActivityStateSummary[] = [];
let latestQuizActivitySummaries: QuizActivityStateSummary[] = [];
let latestPollActivitySummaries: PollActivityStateSummary[] = [];
let latestCodeActivitySummaries: CodeActivityStateSummary[] = [];
let latestSessionPresence: SessionPresenceStateMessage["payload"] | null = null;

const activityNavigationController = createActivityNavigationController({
  navigationContainerElement: dom.dashboardActivityNavElement,
  navigationSelectElement: dom.dashboardActivitySelectElement,
  selectedTitleElement: dom.dashboardSelectedActivityTitleElement,
  selectedMetaElement: dom.dashboardSelectedActivityMetaElement,
  selectedPhaseBadgeElement: dom.dashboardPhaseBadgeElement,
  selectedTimerBadgeElement: dom.dashboardTimerBadgeElement,
  utilityInputElements: {
    quizRevealActivityIdInputElement: dom.quizRevealActivityIdInputElement,
    tpsActivityIdInputElement: dom.tpsActivityIdInputElement,
    tpsActivityTypeSelectElement: dom.tpsActivityTypeSelectElement,
    timerActivityIdInputElement: dom.timerActivityIdInputElement,
    timerActivityTypeSelectElement: dom.timerActivityTypeSelectElement,
    shareActivityIdInputElement: dom.shareActivityIdInputElement,
  },
});

const contextualControlsController = createContextualControlsController({
  activityChartSectionElement: dom.dashboardActivityChartSectionElement,
  codeFilterSectionElement: dom.dashboardCodeFilterSectionElement,
  currentPeerIdentitySectionElement:
    dom.dashboardCurrentPeerIdentitySectionElement,
  peerIdentitySectionElement: dom.dashboardPeerIdentitySectionElement,
  timerSectionElement: dom.dashboardTimerSectionElement,
  revealSectionElement: dom.dashboardRevealSectionElement,
  codeReviewSectionElement: dom.dashboardCodeReviewSectionElement,
  phaseButtonElements: {
    think: dom.tpsThinkButtonElement,
    pair: dom.tpsPairButtonElement,
    share: dom.tpsShareButtonElement,
    done: dom.tpsDoneButtonElement,
  },
});

const codeReviewWorkspaceController = createCodeReviewWorkspaceController({
  getSocket: () => teacherSocket,
  sectionElement: dom.dashboardCodeReviewSectionElement,
  filterStatusElement: dom.codeFilterStatusElement,
  sortModeElement: dom.codeSortModeElement,
  submissionRailElement: dom.dashboardSubmissionRailElement,
  previewTitleElement: dom.dashboardReviewPreviewTitleElement,
  previewMetaElement: dom.dashboardReviewPreviewMetaElement,
  previewStatusElement: dom.dashboardReviewPreviewStatusElement,
  previewTestsElement: dom.dashboardReviewPreviewTestsElement,
  previewCodeElement: dom.dashboardReviewPreviewCodeElement,
  pinButtonElement: dom.dashboardReviewPinButtonElement,
  clearPinButtonElement: dom.dashboardReviewClearPinButtonElement,
  workspaceStatusElement: dom.dashboardCodeReviewStatusElement,
});

void initializeTeacherLessonContext();

activityNavigationController.subscribe(() => {
  renderDashboardOverview();
});
dom.codeFilterStatusElement.addEventListener("change", renderDashboardOverview);
dom.codeSortModeElement.addEventListener("change", renderDashboardOverview);

registerQuizRevealControls({
  getSocket: () => teacherSocket,
  activityIdInputElement: dom.quizRevealActivityIdInputElement,
  revealButtonElement: dom.quizRevealButtonElement,
  hideButtonElement: dom.quizHideButtonElement,
  revealStateOutputElement: dom.quizRevealStateOutputElement,
});

registerTpsPhaseControls({
  getSocket: () => teacherSocket,
  activityIdInputElement: dom.tpsActivityIdInputElement,
  activityTypeSelectElement: dom.tpsActivityTypeSelectElement,
  thinkButtonElement: dom.tpsThinkButtonElement,
  pairButtonElement: dom.tpsPairButtonElement,
  shareButtonElement: dom.tpsShareButtonElement,
  doneButtonElement: dom.tpsDoneButtonElement,
  outputElement: dom.tpsPhaseOutputElement,
});

registerPeerIdentityControls({
  getSocket: () => teacherSocket,
  modeSelectElement: dom.peerIdentityModeSelectElement,
  updateButtonElement: dom.peerIdentityUpdateButtonElement,
  outputElement: dom.peerIdentityOutputElement,
});

registerTpsTimerControls({
  getSocket: () => teacherSocket,
  activityIdInputElement: dom.timerActivityIdInputElement,
  activityTypeSelectElement: dom.timerActivityTypeSelectElement,
  durationInputElement: dom.timerDurationInputElement,
  startButtonElement: dom.timerStartButtonElement,
  stopButtonElement: dom.timerStopButtonElement,
  clearButtonElement: dom.timerClearButtonElement,
  outputElement: dom.timerOutputElement,
});

registerShareControls({
  getSocket: () => teacherSocket,
  activityIdInputElement: dom.shareActivityIdInputElement,
  submittedIdInputElement: dom.shareSubmitterIdInputElement,
  pinButtonElement: dom.sharePinButtonElement,
  clearButtonElement: dom.shareClearButtonElement,
  outputElement: dom.shareOutputElement,
});

registerResetControls({
  getSocket: () => teacherSocket,
  getSelectedActivity: () => activityNavigationController.getSelectedActivity(),
  resetSelectedActivityButtonElement: dom.resetSelectedActivityButtonElement,
  resetAllActivitiesButtonElement: dom.resetAllActivitiesButtonElement,
  outputElement: dom.resetOutputElement,
});

dom.teacherLoginForm.addEventListener("submit", (event: SubmitEvent) => {
  event.preventDefault();

  const teacherPassword = dom.teacherPasswordInput.value.trim();
  if (!teacherPassword) {
    updateStatus(messages.status.enterPassword, "error");
    return;
  }

  if (
    teacherSocket &&
    (teacherSocket.readyState === WebSocket.OPEN ||
      teacherSocket.readyState === WebSocket.CONNECTING)
  ) {
    updateStatus(messages.status.alreadyConnected, "error");
    appendLogLine(messages.logs.alreadyConnected);
    return;
  }

  dom.teacherConnectButton.disabled = true;
  updateStatus(messages.status.connecting, "default");
  updateLiveBadge(messages.liveBadge.connecting, false);
  appendLogLine(messages.logs.openingConnection);

  const webSocketProtocol =
    window.location.protocol === "https:" ? "wss" : "ws";
  const webSocketUrl = `${webSocketProtocol}://${window.location.host}/ws`;

  const socket = new WebSocket(webSocketUrl);
  teacherSocket = socket;

  socket.addEventListener("open", () => {
    appendLogLine(messages.logs.connectionOpened);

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
    appendLogLine(
      formatMessage(messages.logs.receivedMessage, {
        message: event.data,
      }),
    );

    const parsedMessage = tryParseServerMessage(event.data);
    if (!parsedMessage) {
      updateStatus(messages.status.invalidServerMessage, "error");
      updateLiveBadge(messages.liveBadge.error, false);
      appendLogLine(messages.logs.failedToParse);
      dom.teacherConnectButton.disabled = false;
      return;
    }

    handleTeacherServerMessage(parsedMessage);
  });

  socket.addEventListener("close", () => {
    appendLogLine(messages.logs.connectionClosed);
    updateLiveBadge(messages.liveBadge.offline, false);
    dom.teacherConnectButton.disabled = false;
    teacherSocket = null;
  });

  socket.addEventListener("error", () => {
    updateStatus(messages.status.websocketErrorOccurred, "error");
    updateLiveBadge(messages.liveBadge.error, false);
    appendLogLine(messages.logs.websocketError);
    dom.teacherConnectButton.disabled = false;
  });
});

function updateStatus(
  message: string,
  variant: "default" | "connected" | "error",
): void {
  dom.connectionStatusElement.textContent = message;
  dom.connectionStatusElement.className =
    variant === "default" ? "status" : `status ${variant}`;
}

function updateLiveBadge(label: string, connected: boolean): void {
  dom.dashboardLiveBadgeElement.textContent = label;
  dom.dashboardLiveBadgeElement.className = connected
    ? "dashboard-chip dashboard-chip-live"
    : "dashboard-chip dashboard-chip-live-offline";
}

function handleTeacherServerMessage(message: TeacherServerMessage): void {
  if (message.type === "connect_ack") {
    updateStatus(
      formatMessage(messages.status.connected, {
        role: message.payload.role,
        connectionId: message.payload.connectionId,
      }),
      "connected",
    );
    updateLiveBadge(messages.liveBadge.live, true);
    dom.teacherConnectButton.disabled = false;
    return;
  }

  if (message.type === "connect_error") {
    updateStatus(message.payload.message, "error");
    updateLiveBadge(messages.liveBadge.error, false);
    dom.teacherConnectButton.disabled = false;
    return;
  }

  if (message.type === "state_sync") {
    appendLogLine(
      formatMessage(messages.logs.stateSyncReceived, {
        serverTime: new Date(message.payload.serverTime).toISOString(),
      }),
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
      dom.quizAggregateOutputElement,
      message.payload.quizActivities ?? [],
    );
    renderPollAggregateSummaryList(
      dom.pollAggregateOutputElement,
      message.payload.pollActivities ?? [],
    );
    renderActivityPhaseSummaryList(
      dom.tpsPhaseOutputElement,
      message.payload.activities,
    );
    renderActivityTimerSummaryList(
      dom.timerOutputElement,
      message.payload.activities,
    );
    renderPeerIdentityModeFromStateSync(
      dom.peerIdentityOutputElement,
      message.payload.peerIdentityMode,
    );
    dom.peerIdentityModeSelectElement.value = message.payload.peerIdentityMode;
    renderPinnedSubmissionSummaryList(
      dom.shareOutputElement,
      message.payload.activities,
    );
    renderDashboardOverview();
    return;
  }

  if (message.type === "quiz_aggregate") {
    latestQuizActivitySummaries = upsertSummaryByActivityId(
      latestQuizActivitySummaries,
      {
        activityId: message.payload.activityId,
        totalSubmissions: message.payload.totalSubmissions,
        distribution: message.payload.distribution,
        updatedAt: message.payload.updatedAt,
      },
    );
    renderDashboardOverview();
    return;
  }

  if (message.type === "poll_aggregate") {
    latestPollActivitySummaries = upsertSummaryByActivityId(
      latestPollActivitySummaries,
      {
        activityId: message.payload.activityId,
        totalSubmissions: message.payload.totalSubmissions,
        distribution: message.payload.distribution,
        updatedAt: message.payload.updatedAt,
      },
    );
    renderDashboardOverview();
    return;
  }

  if (message.type === "code_submission_update") {
    latestCodeActivitySummaries = upsertSummaryByActivityId(
      latestCodeActivitySummaries,
      message.payload,
    );
    renderDashboardOverview();
    return;
  }

  if (message.type === "phase_change") {
    renderLatestPhaseChange(dom.tpsPhaseOutputElement, message);
    latestActivitySummaries = upsertActivityPhase(
      latestActivitySummaries,
      message.payload.activityId,
      message.payload.phase,
    );
    activityNavigationController.applyPhaseChange(
      message.payload.activityId,
      message.payload.phase,
    );
    return;
  }

  if (message.type === "timer_state") {
    renderLatestTimerState(dom.timerOutputElement, message);
    latestActivitySummaries = upsertActivityTimer(
      latestActivitySummaries,
      message.payload.activityId,
      message.payload.timer,
    );
    activityNavigationController.applyTimerState(
      message.payload.activityId,
      message.payload.timer,
    );
    return;
  }

  if (message.type === "pinned_submission_state") {
    latestActivitySummaries = upsertPinnedSubmissionState(
      latestActivitySummaries,
      message.payload.activityId,
      message.payload.pinnedSubmission,
      message.payload.updatedAt,
    );
    renderDashboardOverview();
    return;
  }

  if (message.type === "peer_identity_mode_state") {
    renderPeerIdentityModeState(dom.peerIdentityOutputElement, message);
    dom.peerIdentityModeSelectElement.value = message.payload.mode;
    return;
  }

  if (message.type === "session_presence_state") {
    latestSessionPresence = message.payload;
    renderDashboardOverview();
    return;
  }

  if (message.type === "quiz_reveal_state") {
    renderQuizRevealState(dom.quizRevealStateOutputElement, message);
  }
}

function renderDashboardOverview(): void {
  const selectedActivity = activityNavigationController.getSelectedActivity();

  contextualControlsController.applySelectedActivity(selectedActivity);

  renderDashboardMetrics(dom.dashboardMetricsGridElement, {
    selectedActivity,
    activities: latestActivitySummaries,
    quizActivities: latestQuizActivitySummaries,
    pollActivities: latestPollActivitySummaries,
    codeActivities: latestCodeActivitySummaries,
    sessionPresence: latestSessionPresence,
  });

  renderSelectedActivityPanels(
    dom.dashboardActivityChartTitleElement,
    dom.dashboardActivityChartSubtitleElement,
    dom.dashboardActivityChartElement,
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
  dom.dashboardLessonTitleElement.textContent = formatMessage(
    messages.manifest.title,
    { lessonId: lessonRouteInfo.lessonId },
  );
  dom.dashboardLessonMetaElement.textContent = formatMessage(
    messages.manifest.routeMeta,
    { lessonId: lessonRouteInfo.lessonId },
  );

  const lessonManifest = await loadTeacherLessonManifest();
  if (!lessonManifest) {
    dom.dashboardLessonMetaElement.textContent = formatMessage(
      messages.manifest.routeMetaMissingManifest,
      { lessonId: lessonRouteInfo.lessonId },
    );
    replaceGlobalManifestMetadata([]);
    activityNavigationController.setManifestMetadata([]);
    activityNavigationController.bootstrapActivitiesFromManifest();
    renderDashboardOverview();
    return;
  }

  dom.dashboardLessonTitleElement.textContent = formatMessage(
    messages.manifest.title,
    { lessonId: lessonManifest.lessonId },
  );
  dom.dashboardLessonMetaElement.textContent = formatMessage(
    messages.manifest.loadedActivities,
    {
      count: lessonManifest.activities.length,
      activityWord:
        lessonManifest.activities.length === 1
          ? messages.words.activitySingular
          : messages.words.activityPlural,
    },
  );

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

function appendLogLine(message: string): void {
  const timestamp = new Date().toLocaleTimeString();
  const nextLine = `[${timestamp}] ${message}`;
  dom.connectionLogElement.textContent =
    dom.connectionLogElement.textContent === messages.logs.initialConnectionLog
      ? nextLine
      : `${dom.connectionLogElement.textContent}\n${nextLine}`;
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
