export interface TeacherDashboardDom {
  teacherLoginForm: HTMLFormElement;
  teacherPasswordInput: HTMLInputElement;
  teacherConnectButton: HTMLButtonElement;
  connectionStatusElement: HTMLElement;
  connectionLogElement: HTMLElement;
  dashboardLiveBadgeElement: HTMLElement;
  dashboardActivityNavElement: HTMLElement;
  dashboardActivitySelectElement: HTMLSelectElement;
  dashboardLessonTitleElement: HTMLElement;
  dashboardLessonMetaElement: HTMLElement;
  dashboardSelectedActivityTitleElement: HTMLElement;
  dashboardSelectedActivityMetaElement: HTMLElement;
  dashboardPhaseBadgeElement: HTMLElement;
  dashboardTimerBadgeElement: HTMLElement;
  dashboardMetricsGridElement: HTMLElement;
  dashboardActivityChartTitleElement: HTMLElement;
  dashboardActivityChartSubtitleElement: HTMLElement;
  dashboardActivityChartElement: HTMLElement;
  dashboardActivityChartSectionElement: HTMLElement;
  dashboardCodeFilterSectionElement: HTMLElement;
  dashboardCurrentPeerIdentitySectionElement: HTMLElement;
  dashboardPeerIdentitySectionElement: HTMLElement;
  dashboardTimerSectionElement: HTMLElement;
  dashboardRevealSectionElement: HTMLElement;
  dashboardResetSectionElement: HTMLElement;
  dashboardCodeReviewSectionElement: HTMLElement;
  dashboardSubmissionRailElement: HTMLElement;
  dashboardReviewPreviewTitleElement: HTMLElement;
  dashboardReviewPreviewMetaElement: HTMLElement;
  dashboardReviewPreviewStatusElement: HTMLElement;
  dashboardReviewPreviewTestsElement: HTMLElement;
  dashboardReviewPreviewCodeElement: HTMLElement;
  dashboardReviewPinButtonElement: HTMLButtonElement;
  dashboardReviewClearPinButtonElement: HTMLButtonElement;
  dashboardCodeReviewStatusElement: HTMLElement;
  quizAggregateOutputElement: HTMLElement;
  quizRevealActivityIdInputElement: HTMLInputElement;
  quizRevealButtonElement: HTMLButtonElement;
  quizHideButtonElement: HTMLButtonElement;
  quizRevealStateOutputElement: HTMLElement;
  pollAggregateOutputElement: HTMLElement;
  tpsActivityIdInputElement: HTMLInputElement;
  tpsActivityTypeSelectElement: HTMLSelectElement;
  tpsThinkButtonElement: HTMLButtonElement;
  tpsPairButtonElement: HTMLButtonElement;
  tpsShareButtonElement: HTMLButtonElement;
  tpsDoneButtonElement: HTMLButtonElement;
  tpsPhaseOutputElement: HTMLElement;
  peerIdentityModeSelectElement: HTMLSelectElement;
  peerIdentityUpdateButtonElement: HTMLButtonElement;
  peerIdentityOutputElement: HTMLElement;
  timerActivityIdInputElement: HTMLInputElement;
  timerActivityTypeSelectElement: HTMLSelectElement;
  timerDurationInputElement: HTMLInputElement;
  timerStartButtonElement: HTMLButtonElement;
  timerStopButtonElement: HTMLButtonElement;
  timerClearButtonElement: HTMLButtonElement;
  timerOutputElement: HTMLElement;
  resetSelectedActivityButtonElement: HTMLButtonElement;
  resetAllActivitiesButtonElement: HTMLButtonElement;
  resetOutputElement: HTMLElement;
  codeFilterStatusElement: HTMLSelectElement;
  codeSortModeElement: HTMLSelectElement;
  shareActivityIdInputElement: HTMLInputElement;
  shareSubmitterIdInputElement: HTMLInputElement;
  sharePinButtonElement: HTMLButtonElement;
  shareClearButtonElement: HTMLButtonElement;
  shareOutputElement: HTMLElement;
}

export function getTeacherDashboardDom(): TeacherDashboardDom {
  return {
    teacherLoginForm: queryRequired("#teacher-login-form"),
    teacherPasswordInput: queryRequired("#teacher-password"),
    teacherConnectButton: queryRequired("#teacher-connect-button"),
    connectionStatusElement: queryRequired("#connection-status"),
    connectionLogElement: queryRequired("#connection-log"),
    dashboardLiveBadgeElement: queryRequired("#dashboard-live-badge"),
    dashboardActivityNavElement: queryRequired("#dashboard-activity-nav"),
    dashboardActivitySelectElement: queryRequired("#dashboard-activity-select"),
    dashboardLessonTitleElement: queryRequired("#dashboard-lesson-title"),
    dashboardLessonMetaElement: queryRequired("#dashboard-lesson-meta"),
    dashboardSelectedActivityTitleElement: queryRequired(
      "#dashboard-selected-activity-title",
    ),
    dashboardSelectedActivityMetaElement: queryRequired(
      "#dashboard-selected-activity-meta",
    ),
    dashboardPhaseBadgeElement: queryRequired("#dashboard-phase-badge"),
    dashboardTimerBadgeElement: queryRequired("#dashboard-timer-badge"),
    dashboardMetricsGridElement: queryRequired("#dashboard-metrics-grid"),
    dashboardActivityChartTitleElement: queryRequired(
      "#dashboard-activity-chart-title",
    ),
    dashboardActivityChartSubtitleElement: queryRequired(
      "#dashboard-activity-chart-subtitle",
    ),
    dashboardActivityChartElement: queryRequired("#dashboard-activity-chart"),
    dashboardActivityChartSectionElement: queryRequired(
      "#dashboard-activity-chart-section",
    ),
    dashboardCodeFilterSectionElement: queryRequired(
      "#dashboard-code-filter-section",
    ),
    dashboardCurrentPeerIdentitySectionElement: queryRequired(
      "#dashboard-peer-identity-section",
    ),
    dashboardPeerIdentitySectionElement: queryRequired(
      "#dashboard-peer-identity-controls-section",
    ),
    dashboardTimerSectionElement: queryRequired("#dashboard-timer-section"),
    dashboardRevealSectionElement: queryRequired("#dashboard-reveal-section"),
    dashboardResetSectionElement: queryRequired("#dashboard-reset-section"),
    dashboardCodeReviewSectionElement: queryRequired(
      "#dashboard-code-review-section",
    ),
    dashboardSubmissionRailElement: queryRequired("#dashboard-submission-rail"),
    dashboardReviewPreviewTitleElement: queryRequired(
      "#dashboard-review-preview-title",
    ),
    dashboardReviewPreviewMetaElement: queryRequired(
      "#dashboard-review-preview-meta",
    ),
    dashboardReviewPreviewStatusElement: queryRequired(
      "#dashboard-review-preview-status",
    ),
    dashboardReviewPreviewTestsElement: queryRequired(
      "#dashboard-review-preview-tests",
    ),
    dashboardReviewPreviewCodeElement: queryRequired(
      "#dashboard-review-preview-code",
    ),
    dashboardReviewPinButtonElement: queryRequired("#dashboard-review-pin-button"),
    dashboardReviewClearPinButtonElement: queryRequired(
      "#dashboard-review-clear-pin-button",
    ),
    dashboardCodeReviewStatusElement: queryRequired(
      "#dashboard-code-review-status",
    ),
    quizAggregateOutputElement: queryRequired("#quiz-aggregate-output"),
    quizRevealActivityIdInputElement: queryRequired("#quiz-reveal-activity-id"),
    quizRevealButtonElement: queryRequired("#quiz-reveal-button"),
    quizHideButtonElement: queryRequired("#quiz-hide-button"),
    quizRevealStateOutputElement: queryRequired("#quiz-reveal-state-output"),
    pollAggregateOutputElement: queryRequired("#poll-aggregate-output"),
    tpsActivityIdInputElement: queryRequired("#tps-activity-id"),
    tpsActivityTypeSelectElement: queryRequired("#tps-activity-type"),
    tpsThinkButtonElement: queryRequired("#tps-think-button"),
    tpsPairButtonElement: queryRequired("#tps-pair-button"),
    tpsShareButtonElement: queryRequired("#tps-share-button"),
    tpsDoneButtonElement: queryRequired("#tps-done-button"),
    tpsPhaseOutputElement: queryRequired("#tps-phase-output"),
    peerIdentityModeSelectElement: queryRequired("#peer-identity-mode"),
    peerIdentityUpdateButtonElement: queryRequired(
      "#peer-identity-update-button",
    ),
    peerIdentityOutputElement: queryRequired("#peer-identity-output"),
    timerActivityIdInputElement: queryRequired("#timer-activity-id"),
    timerActivityTypeSelectElement: queryRequired("#timer-activity-type"),
    timerDurationInputElement: queryRequired("#timer-duration-seconds"),
    timerStartButtonElement: queryRequired("#timer-start-button"),
    timerStopButtonElement: queryRequired("#timer-stop-button"),
    timerClearButtonElement: queryRequired("#timer-clear-button"),
    timerOutputElement: queryRequired("#timer-output"),
    resetSelectedActivityButtonElement: queryRequired(
      "#reset-selected-activity-button",
    ),
    resetAllActivitiesButtonElement: queryRequired(
      "#reset-all-activities-button",
    ),
    resetOutputElement: queryRequired("#reset-output"),
    codeFilterStatusElement: queryRequired("#code-filter-status"),
    codeSortModeElement: queryRequired("#code-sort-mode"),
    shareActivityIdInputElement: queryRequired("#share-activity-id"),
    shareSubmitterIdInputElement: queryRequired("#share-submitter-id"),
    sharePinButtonElement: queryRequired("#share-pin-button"),
    shareClearButtonElement: queryRequired("#share-clear-button"),
    shareOutputElement: queryRequired("#share-output"),
  };
}

function queryRequired<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Teacher dashboard DOM element is missing: ${selector}`);
  }

  return element;
}
