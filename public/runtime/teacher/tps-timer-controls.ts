import type { ActivityStateSummary } from "../../../src/shared/ws/connect.js";
import type { TimerStateMessage } from "../../../src/shared/ws/timer.js";
import { formatMessage } from "../i18n/format-message.js";
import messages from "../messages/teacher-controls.json";

export interface TpsTimerControlsDependencies {
  getSocket(): WebSocket | null;
  activityIdInputElement: HTMLInputElement;
  activityTypeSelectElement: HTMLSelectElement;
  durationInputElement: HTMLInputElement;
  startButtonElement: HTMLButtonElement;
  stopButtonElement: HTMLButtonElement;
  clearButtonElement: HTMLButtonElement;
  outputElement: HTMLElement;
}

export function registerTpsTimerControls(
  dependencies: TpsTimerControlsDependencies,
): void {
  const {
    getSocket,
    activityIdInputElement,
    activityTypeSelectElement,
    durationInputElement,
    startButtonElement,
    stopButtonElement,
    clearButtonElement,
    outputElement,
  } = dependencies;

  startButtonElement.addEventListener("click", () => {
    sendTimerUpdate(
      getSocket,
      activityIdInputElement.value.trim(),
      activityTypeSelectElement.value,
      "start",
      Number(durationInputElement.value),
      outputElement,
    );
  });

  stopButtonElement.addEventListener("click", () => {
    sendTimerUpdate(
      getSocket,
      activityIdInputElement.value.trim(),
      activityTypeSelectElement.value,
      "stop",
      undefined,
      outputElement,
    );
  });

  clearButtonElement.addEventListener("click", () => {
    sendTimerUpdate(
      getSocket,
      activityIdInputElement.value.trim(),
      activityTypeSelectElement.value,
      "clear",
      undefined,
      outputElement,
    );
  });
}

export function renderLatestTimerState(
  targetElement: HTMLElement,
  message: TimerStateMessage,
): void {
  renderActivityTimerSummaryList(targetElement, [
    {
      activityId: message.payload.activityId,
      type: message.payload.activityType,
      createdAt: message.payload.timer.updatedAt ?? Date.now(),
      phase: "INACTIVE",
      phaseUpdatedAt: null,
      timer: message.payload.timer,
      pinnedSubmission: null,
      pinnedSubmissionUpdatedAt: null,
      revealState: {
        revealed: false,
        updatedAt: null,
      },
    },
  ]);
}

export function renderActivityTimerSummaryList(
  targetElement: HTMLElement,
  summaries: ActivityStateSummary[],
): void {
  if (summaries.length === 0) {
    targetElement.textContent = messages.timer.noUpdates;
    return;
  }

  const blocks = summaries.map((summary) => {
    const timer = summary.timer;

    return formatMessage(messages.timer.summary, {
      activityId: summary.activityId,
      activityType: summary.type,
      running: timer.running
        ? messages.timer.runningYes
        : messages.timer.runningNo,
      duration: formatDuration(timer.durationMs),
      remaining: formatDuration(timer.remainingMs),
      updatedAt: timer.updatedAt
        ? new Date(timer.updatedAt).toLocaleTimeString()
        : messages.timer.notSet,
    });
  });
  targetElement.textContent = blocks.join("\n\n---\n\n");
}

function sendTimerUpdate(
  getSocket: () => WebSocket | null,
  activityId: string,
  activityType: string,
  action: "start" | "stop" | "clear",
  durationSeconds: number | undefined,
  targetElement: HTMLElement,
): void {
  const socket = getSocket();

  if (!activityId) {
    targetElement.textContent = messages.timer.missingActivityId;
    return;
  }

  if (activityType !== "quiz" && activityType !== "poll" && activityType !== "code") {
    targetElement.textContent = messages.timer.invalidActivityType;
    return;
  }

  if (!socket || socket.readyState !== WebSocket.OPEN) {
    targetElement.textContent = messages.timer.socketNotConnected;
    return;
  }

  const payload: {
    activityId: string;
    activityType: "quiz" | "poll" | "code";
    action: "start" | "stop" | "clear";
    durationMs?: number;
  } = {
    activityId,
    activityType,
    action,
  };

  if (action === "start") {
    payload.durationMs = Math.max(1, durationSeconds ?? 60) * 1000;
  }

  socket.send(
    JSON.stringify({
      type: "timer_update",
      payload,
    }),
  );

  const durationSuffix = payload.durationMs
    ? formatMessage(messages.timer.durationSuffix, {
        duration: formatDuration(payload.durationMs),
      })
    : "";
  targetElement.textContent = formatMessage(messages.timer.sendingUpdate, {
    activityId,
    activityType,
    action,
    durationSuffix,
  });
}

function formatDuration(durationMs: number | null): string {
  if (durationMs === null) {
    return messages.timer.notSet;
  }

  const totalSeconds = Math.ceil(durationMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
}
