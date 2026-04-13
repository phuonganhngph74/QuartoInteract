import type { PinnedSubmissionStateMessage } from "../../../src/shared/ws/share.js";
import type { ActivityStateSummary } from "../../../src/shared/ws/connect.js";
import { formatMessage } from "../i18n/format-message.js";
import messages from "../messages/teacher-controls.json";

export interface ShareControlsDependencies {
  getSocket(): WebSocket | null;
  activityIdInputElement: HTMLInputElement;
  submittedIdInputElement: HTMLInputElement;
  pinButtonElement: HTMLButtonElement;
  clearButtonElement: HTMLButtonElement;
  outputElement: HTMLElement;
}

export function registerShareControls(dependencies: ShareControlsDependencies) {
  const {
    getSocket,
    activityIdInputElement,
    submittedIdInputElement,
    pinButtonElement,
    clearButtonElement,
    outputElement,
  } = dependencies;

  pinButtonElement.addEventListener("click", () => {
    const socket = getSocket();
    const activityId = activityIdInputElement.value.trim();
    const submittedId = submittedIdInputElement.value.trim();

    if (!activityId || !submittedId) {
      outputElement.textContent =
        messages.share.missingActivityAndSubmission;
      return;
    }

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      outputElement.textContent = messages.share.socketNotConnected;
      return;
    }

    socket.send(
      JSON.stringify({
        type: "pin_submission_update",
        payload: {
          activityId,
          action: "pin",
          submittedId,
        },
      }),
    );

    outputElement.textContent = formatMessage(
      messages.share.pinRequestSent,
      { activityId, submittedId },
    );
  });

  clearButtonElement.addEventListener("click", () => {
    const socket = getSocket();
    const activityId = activityIdInputElement.value.trim();

    if (!activityId) {
      outputElement.textContent = messages.share.missingActivity;
      return;
    }

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      outputElement.textContent = messages.share.socketNotConnected;
      return;
    }

    socket.send(
      JSON.stringify({
        type: "pin_submission_update",
        payload: {
          activityId,
          action: "clear",
        },
      }),
    );

    outputElement.textContent = formatMessage(
      messages.share.clearRequestSent,
      { activityId },
    );
  });
}

export function renderPinnedSubmissionState(
  targetElement: HTMLElement,
  message: PinnedSubmissionStateMessage,
) {
  const pinnedSubmission = message.payload.pinnedSubmission;
  if (!pinnedSubmission) {
    targetElement.textContent = formatMessage(
      messages.share.noPinnedSubmissionForActivity,
      { activityId: message.payload.activityId },
    );
    return;
  }

  targetElement.textContent = formatMessage(
    messages.share.pinnedSubmissionDetail,
    {
      activityId: message.payload.activityId,
      submittedId: pinnedSubmission.submittedId,
      submittedAt: new Date(pinnedSubmission.submittedAt).toLocaleString(),
      codePreview: pinnedSubmission.codePreview,
    },
  );
}

export function renderPinnedSubmissionSummaryList(
  targetElement: HTMLElement,
  activitySummaries: ActivityStateSummary[],
) {
  const codeActivities = activitySummaries.filter(
    (activitySummary) => activitySummary.type === "code",
  );
  if (codeActivities.length === 0) {
    targetElement.textContent = messages.share.noPinnedSubmissionState;
    return;
  }

  const blocks = codeActivities.map((activitySummary) => {
    if (!activitySummary.pinnedSubmission) {
      return formatMessage(messages.share.noPinnedSubmissionSummary, {
        activityId: activitySummary.activityId,
      });
    }
    return formatMessage(messages.share.pinnedSubmissionSummary, {
      activityId: activitySummary.activityId,
      submittedId: activitySummary.pinnedSubmission.submittedId,
      submittedAt: new Date(
        activitySummary.pinnedSubmission.submittedAt,
      ).toLocaleTimeString(),
      codePreview: activitySummary.pinnedSubmission.codePreview,
    });
  });
  targetElement.textContent = blocks.join("\n\n---\n\n");
}
