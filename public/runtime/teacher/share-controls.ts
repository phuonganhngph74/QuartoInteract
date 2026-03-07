import type { PinnedSubmissionStateMessage } from "../../../src/shared/ws/share.js";
import type { ActivityStateSummary } from "../../../src/shared/ws/connect.js";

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
        "Please enter both Activity ID and Submitted ID.";
      return;
    }

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      outputElement.textContent = "WebSocket connection is not established.";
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

    outputElement.textContent = `Pin requiest sent.\nActivity: ${activityId}\nSubmitted ID: ${submittedId}`;
  });

  clearButtonElement.addEventListener("click", () => {
    const socket = getSocket();
    const activityId = activityIdInputElement.value.trim();

    if (!activityId) {
      outputElement.textContent = "Please enter the Activity ID.";
      return;
    }

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      outputElement.textContent = "WebSocket connection is not established.";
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

    outputElement.textContent = `Clear pin request sent for Activity: ${activityId}`;
  });
}

export function renderPinnedSubmissionState(
  targetElement: HTMLElement,
  message: PinnedSubmissionStateMessage,
) {
  const pinnedSubmission = message.payload.pinnedSubmission;
  if (!pinnedSubmission) {
    targetElement.textContent = `Activity ${message.payload.activityId} has no pinned submission.`;
    return;
  }

  targetElement.textContent =
    `Activity: ${message.payload.activityId}\n` +
    `Pinned Submission ID: ${pinnedSubmission.submittedId}\n` +
    `Submiited at: ${new Date(pinnedSubmission.submittedAt).toLocaleString()}` +
    `${pinnedSubmission.codePreview}`;
}

export function renderPinnedSubmissionSummaryList(
  targetElement: HTMLElement,
  activitySummaries: ActivityStateSummary[],
) {
  const codeActivities = activitySummaries.filter(
    (activitySummary) => activitySummary.type === "code",
  );
  if (codeActivities.length === 0) {
    targetElement.textContent = "No pinned submission state received yet";
    return;
  }

  const blocks = codeActivities.map((activitySummary) => {
    if (!activitySummary.pinnedSubmission) {
      return `${activitySummary.activityId}: No pinned submission`;
    }
    return (
      `Activity: ${activitySummary.activityId}\n` +
      `Pinned submitter: ${activitySummary.pinnedSubmission.submittedId}\n` +
      `Submitted at: ${new Date(
        activitySummary.pinnedSubmission.submittedAt,
      ).toLocaleTimeString()}\n\n` +
      `${activitySummary.pinnedSubmission.codePreview}`
    );
  });
  targetElement.textContent = blocks.join("\n\n---\n\n");
}
