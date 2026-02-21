import { PhaseChangeMessage } from "../../../src/shared/ws/tps.js";
import { ActivityStateSummary } from "../../../src/shared/ws/connect.js";

export interface TpsPhaseControlsDependencies {
  getSocket(): WebSocket | null;
  activityIdInputElement: HTMLInputElement;
  activityTypeSelectElement: HTMLSelectElement;
  thinkButtonElement: HTMLButtonElement;
  pairButtonElement: HTMLButtonElement;
  shareButtonElement: HTMLButtonElement;
  doneButtonElement: HTMLButtonElement;
  outputElement: HTMLElement;
}

export function registerTpsPhaseControls(
  dependencies: TpsPhaseControlsDependencies,
) {
  const {
    getSocket,
    activityIdInputElement,
    activityTypeSelectElement,
    thinkButtonElement,
    pairButtonElement,
    shareButtonElement,
    doneButtonElement,
    outputElement,
  } = dependencies;

  thinkButtonElement.addEventListener("click", () => {
    sendPhaseUpdate(
      getSocket,
      activityIdInputElement.value.trim(),
      activityTypeSelectElement.value,
      "THINK",
      outputElement,
    );
  });

  pairButtonElement.addEventListener("click", () => {
    sendPhaseUpdate(
      getSocket,
      activityIdInputElement.value.trim(),
      activityTypeSelectElement.value,
      "PAIR",
      outputElement,
    );
  });

  shareButtonElement.addEventListener("click", () => {
    sendPhaseUpdate(
      getSocket,
      activityIdInputElement.value.trim(),
      activityTypeSelectElement.value,
      "SHARE",
      outputElement,
    );
  });

  doneButtonElement.addEventListener("click", () => {
    sendPhaseUpdate(
      getSocket,
      activityIdInputElement.value.trim(),
      activityTypeSelectElement.value,
      "DONE",
      outputElement,
    );
  });
}

export function renderLatestPhaseChange(
  targetElement: HTMLElement,
  message: PhaseChangeMessage,
) {
  renderActivityPhaseSummaryList(targetElement, [
    {
      activityId: message.payload.activityId,
      type: message.payload.activityType,
      createdAt: message.payload.changedAt,
      phase: message.payload.phase,
      phaseUpdatedAt: message.payload.changedAt,
      revealState: {
        revealed: false,
        updatedAt: null,
      },
    },
  ]);
}

export function renderActivityPhaseSummaryList(
  targetElement: HTMLElement,
  summaries: ActivityStateSummary[],
) {
  if (summaries.length === 0) {
    targetElement.textContent = "No activity phase updates received yet.";
    return;
  }

  const blocks = summaries.map((summary) => {
    return (
      `Activity: ${summary.activityId}\n` +
      `Type: ${summary.type}\n` +
      `Phase: ${summary.phase}\n` +
      `Phase Updated At: ${summary.phaseUpdatedAt ? new Date(summary.phaseUpdatedAt).toLocaleTimeString() : "Not updated yet"}\n`
    );
  });
  targetElement.textContent = blocks.join("\n\n---\n\n");
}

function sendPhaseUpdate(
  getSocket: () => WebSocket | null,
  activityId: string,
  activityType: string,
  phase: string,
  targetElement: HTMLElement,
) {
  const socket = getSocket();

  if (!activityId) {
    targetElement.textContent = "Please enter a valid activity ID.";
    return;
  }

  if (
    activityType !== "quiz" &&
    activityType !== "poll" &&
    activityType !== "code"
  ) {
    targetElement.textContent = "Please select a valid activity type.";
    return;
  }

  if (!socket || socket.readyState !== WebSocket.OPEN) {
    targetElement.textContent = "Teacher Websocket connection is not open.";
    return;
  }

  socket.send(
    JSON.stringify({
      type: "phase_update",
      payload: {
        activityId,
        activityType,
        phase,
      },
    }),
  );
  targetElement.textContent =
    `Sending phase update...\n` +
    `Activity ID: ${activityId}\n` +
    `Activity Type: ${activityType}\n` +
    `Phase: ${phase}`;
}
