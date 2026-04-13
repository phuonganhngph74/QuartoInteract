import type { ActivityStateSummary } from "../../../src/shared/ws/connect.js";
import type { PhaseChangeMessage } from "../../../src/shared/ws/tps.js";
import { formatMessage } from "../i18n/format-message.js";
import messages from "../messages/teacher-controls.json";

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
): void {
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
): void {
  renderActivityPhaseSummaryList(targetElement, [
    {
      activityId: message.payload.activityId,
      type: message.payload.activityType,
      createdAt: message.payload.changedAt,
      phase: message.payload.phase,
      phaseUpdatedAt: message.payload.changedAt,
      timer: {
        running: false,
        durationMs: null,
        remainingMs: null,
        startedAt: null,
        endsAt: null,
        updatedAt: null,
      },
      pinnedSubmission: null,
      pinnedSubmissionUpdatedAt: null,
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
): void {
  if (summaries.length === 0) {
    targetElement.textContent = messages.phase.noUpdates;
    return;
  }

  const blocks = summaries.map((summary) => {
    return formatMessage(messages.phase.summary, {
      activityId: summary.activityId,
      activityType: summary.type,
      phase: summary.phase,
      updatedAt: summary.phaseUpdatedAt
        ? new Date(summary.phaseUpdatedAt).toLocaleTimeString()
        : messages.phase.notUpdatedYet,
    });
  });
  targetElement.textContent = blocks.join("\n\n---\n\n");
}

function sendPhaseUpdate(
  getSocket: () => WebSocket | null,
  activityId: string,
  activityType: string,
  phase: string,
  targetElement: HTMLElement,
): void {
  const socket = getSocket();

  if (!activityId) {
    targetElement.textContent = messages.phase.missingActivityId;
    return;
  }

  if (
    activityType !== "quiz" &&
    activityType !== "poll" &&
    activityType !== "code"
  ) {
    targetElement.textContent = messages.phase.invalidActivityType;
    return;
  }

  if (!socket || socket.readyState !== WebSocket.OPEN) {
    targetElement.textContent = messages.phase.socketNotConnected;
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
  targetElement.textContent = formatMessage(messages.phase.sendingUpdate, {
    activityId,
    activityType,
    phase,
  });
}
